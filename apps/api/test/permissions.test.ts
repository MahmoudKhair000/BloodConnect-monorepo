// Who may do what: role checks and hospital scoping. Two hospitals are used to
// prove one hospital's staff can't reach the other's data, even though
// BloodConnect runs for a single hospital today.
import { describe, expect, it } from 'vitest';
import {
	PASSWORD,
	api,
	asDonor,
	createDonor,
	createHospitalTeam,
	prisma,
} from './helpers.js';

describe('role checks', () => {
	it('only admins can list staff', async () => {
		const team = await createHospitalTeam();
		expect((await api().get('/staff').set(team.as.coordinator)).status).toBe(403);
		expect((await api().get('/staff').set(team.as.verifier)).status).toBe(403);
		expect((await api().get('/staff').set(team.as.admin)).status).toBe(200);
	});

	it('donors cannot list donors or read another donor', async () => {
		const donor = await createDonor();
		const other = await createDonor();
		expect((await api().get('/donors').set(asDonor(donor))).status).toBe(403);
		expect((await api().get(`/donors/${other.id}`).set(asDonor(donor))).status).toBe(403);
		expect((await api().get(`/donors/${donor.id}`).set(asDonor(donor))).status).toBe(200);
	});

	it('donors cannot create blood requests', async () => {
		const team = await createHospitalTeam();
		const donor = await createDonor();
		const res = await api()
			.post('/requests/new')
			.set(asDonor(donor))
			.send({ patientName: 'P', bloodGroup: 'O_NEGATIVE', component: 'RED_CELLS', units: 1, hospitalId: team.hospital.id });
		expect(res.status).toBe(403);
	});

	it('hospitals cannot be created through the API', async () => {
		const team = await createHospitalTeam();
		const res = await api()
			.post('/hospitals/new')
			.set(team.as.admin)
			.send({ name: 'X', city: 'Y', contactPhone: '1' });
		expect(res.status).toBe(404);
		expect(await prisma.hospital.count()).toBe(1);
	});
});

describe('creating staff', () => {
	it('an admin adds staff to their own hospital', async () => {
		const team = await createHospitalTeam();
		const res = await api()
			.post('/staff/new')
			.set(team.as.admin)
			.send({ firstName: 'New', lastName: 'Coordinator', role: 'COORDINATOR', email: 'new@test.local', password: PASSWORD });
		expect(res.status).toBe(200);
		expect(res.body.data).toMatchObject({ hospitalId: team.hospital.id, role: 'COORDINATOR' });
		expect(res.body.data).not.toHaveProperty('passwordHash');
	});

	it('refuses the HOSPITAL_ADMIN role', async () => {
		const team = await createHospitalTeam();
		const res = await api()
			.post('/staff/new')
			.set(team.as.admin)
			.send({ firstName: 'A', lastName: 'B', role: 'HOSPITAL_ADMIN', email: 'admin2@test.local', password: PASSWORD });
		expect(res.status).toBe(403);
	});

	it('refuses another hospital in the body', async () => {
		const a = await createHospitalTeam('A');
		const b = await createHospitalTeam('B');
		const res = await api()
			.post('/staff/new')
			.set(a.as.admin)
			.send({ firstName: 'A', lastName: 'B', role: 'COORDINATOR', email: 'x@test.local', password: PASSWORD, hospitalId: b.hospital.id });
		expect(res.status).toBe(403);
	});

	it('answers 409 for an email already in use', async () => {
		const team = await createHospitalTeam();
		const res = await api()
			.post('/staff/new')
			.set(team.as.admin)
			.send({ firstName: 'A', lastName: 'B', role: 'COORDINATOR', email: team.coordinator.email, password: PASSWORD });
		expect(res.status).toBe(409);
	});
});

describe('hospital scoping', () => {
	it("an admin can't read or change another hospital's staff", async () => {
		const a = await createHospitalTeam('A');
		const b = await createHospitalTeam('B');
		expect((await api().get(`/staff/hospital/${b.hospital.id}`).set(a.as.admin)).status).toBe(403);
		expect((await api().get(`/staff/member/${b.coordinator.id}`).set(a.as.admin)).status).toBe(403);
		expect(
			(await api().post(`/staff/edit/${b.coordinator.id}`).set(a.as.admin).send({ firstName: 'Hacked' })).status,
		).toBe(403);
		expect((await api().put(`/staff/status/suspend/${b.coordinator.id}`).set(a.as.admin)).status).toBe(403);

		const untouched = await prisma.staffMember.findUniqueOrThrow({ where: { id: b.coordinator.id } });
		expect(untouched).toMatchObject({ firstName: 'Test', status: 'ACTIVE' });
	});

	it('the staff list only shows the caller\'s hospital', async () => {
		const a = await createHospitalTeam('A');
		await createHospitalTeam('B');
		const res = await api().get('/staff').set(a.as.admin);
		expect(res.status).toBe(200);
		expect(res.body.data).toHaveLength(3);
		expect(res.body.data.every((s: { hospitalId: string }) => s.hospitalId === a.hospital.id)).toBe(true);
	});

	it("an admin can't adjust or edit another hospital", async () => {
		const a = await createHospitalTeam('A');
		const b = await createHospitalTeam('B');
		const adjust = await api()
			.post(`/hospitals/${b.hospital.id}/inventory/adjust`)
			.set(a.as.admin)
			.send({ bloodGroup: 'O_NEGATIVE', component: 'RED_CELLS', units: 5, operation: 'ADD' });
		expect(adjust.status).toBe(403);
		const edit = await api().post(`/hospitals/edit/${b.hospital.id}`).set(a.as.admin).send({ name: 'Hacked' });
		expect(edit.status).toBe(403);
	});

	it("staff can't create blood requests for another hospital", async () => {
		const a = await createHospitalTeam('A');
		const b = await createHospitalTeam('B');
		const res = await api()
			.post('/requests/new')
			.set(a.as.coordinator)
			.send({ patientName: 'P', bloodGroup: 'O_NEGATIVE', component: 'RED_CELLS', units: 1, hospitalId: b.hospital.id });
		expect(res.status).toBe(403);
	});

	it("staff can't read another hospital's inventory", async () => {
		const a = await createHospitalTeam('A');
		const b = await createHospitalTeam('B');
		expect((await api().get(`/hospitals/${b.hospital.id}/inventory`).set(a.as.coordinator)).status).toBe(403);
		expect((await api().get(`/hospitals/${b.hospital.id}/inventory`).set(a.as.admin)).status).toBe(403);
		const own = await api().get(`/hospitals/${a.hospital.id}/inventory`).set(a.as.coordinator);
		expect(own.status).toBe(200);
		expect(own.body.data.stocks).toHaveLength(32);
	});
});

describe('admins and their own account', () => {
	it("an admin can't suspend themselves or change their own role", async () => {
		const team = await createHospitalTeam();
		expect((await api().put(`/staff/status/suspend/${team.admin.id}`).set(team.as.admin)).status).toBe(403);
		expect((await api().patch(`/staff/role/coordinator/${team.admin.id}`).set(team.as.admin)).status).toBe(403);
	});

	it('an admin can suspend a colleague, who is then locked out', async () => {
		const team = await createHospitalTeam();
		const res = await api().put(`/staff/status/suspend/${team.coordinator.id}`).set(team.as.admin);
		expect(res.status).toBe(200);
		expect((await api().get('/me').set(team.as.coordinator)).status).toBe(403);
	});
});
