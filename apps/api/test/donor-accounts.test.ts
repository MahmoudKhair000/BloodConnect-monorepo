// Donor account status: an admin suspends (DELETE /donors/:id), a donor
// deactivates themself, and the ways back: staff reactivation (an admin for a
// suspension) and the donor's own POST /donors/reactivate. Leaving ACTIVE
// cancels the donor's SCHEDULED donations; coming back does not restore them.
import { describe, expect, it } from 'vitest';
import {
	PASSWORD,
	api,
	asDonor,
	createDonationRecord,
	createDonor,
	createHospitalTeam,
	prisma,
} from './helpers.js';

const donationStatuses = async (donorId: string) =>
	(await prisma.donation.findMany({ where: { donorId }, orderBy: { createdAt: 'asc' } })).map(
		(d) => d.status,
	);

describe('an admin suspending a donor', () => {
	it('suspends the account and cancels only scheduled donations', async () => {
		const team = await createHospitalTeam();
		const donor = await createDonor();
		await createDonationRecord(team.hospital.id, donor, { status: 'SCHEDULED' });
		await createDonationRecord(team.hospital.id, donor, { status: 'SCHEDULED' });
		await createDonationRecord(team.hospital.id, donor, { status: 'COLLECTED' });

		const res = await api().delete(`/donors/${donor.id}`).set(team.as.admin);
		expect(res.status).toBe(200);
		expect(res.body.data.cancelledDonations).toBe(2);
		expect(res.body.data.donor).not.toHaveProperty('passwordHash');
		expect((await prisma.donor.findUniqueOrThrow({ where: { id: donor.id } })).status).toBe('SUSPENDED');
		expect(await donationStatuses(donor.id)).toEqual(['CANCELLED', 'CANCELLED', 'COLLECTED']);
		const cancelled = await prisma.donation.findFirstOrThrow({ where: { donorId: donor.id, status: 'CANCELLED' } });
		expect(cancelled.cancelledAt).not.toBeNull();
	});

	it('only admins can suspend', async () => {
		const team = await createHospitalTeam();
		const donor = await createDonor();
		expect((await api().delete(`/donors/${donor.id}`).set(team.as.coordinator)).status).toBe(403);
		expect((await api().delete(`/donors/${donor.id}`).set(team.as.verifier)).status).toBe(403);
		expect((await api().delete(`/donors/${donor.id}`).set(asDonor(donor))).status).toBe(403);
		expect((await prisma.donor.findUniqueOrThrow({ where: { id: donor.id } })).status).toBe('ACTIVE');
	});

	it('answers 403, not 401, to a signed-in donor on an admin route', async () => {
		const donor = await createDonor();
		expect((await api().get('/staff').set(asDonor(donor))).status).toBe(403);
	});

	it('answers 409 when already suspended and 404 for an unknown donor', async () => {
		const team = await createHospitalTeam();
		const donor = await createDonor({ status: 'SUSPENDED' });
		expect((await api().delete(`/donors/${donor.id}`).set(team.as.admin)).status).toBe(409);
		expect(
			(await api().delete('/donors/00000000-0000-4000-8000-000000000000').set(team.as.admin)).status,
		).toBe(404);
	});

	it('a suspended donor is locked out and cannot reactivate themself', async () => {
		const team = await createHospitalTeam();
		const donor = await createDonor();
		const headers = asDonor(donor);
		await api().delete(`/donors/${donor.id}`).set(team.as.admin);

		expect((await api().get('/me').set(headers)).status).toBe(403);
		const login = await api().post('/donors/login').send({ email: donor.email, password: PASSWORD });
		expect(login.status).toBe(403);
		expect(login.body.code).toBe('ACCOUNT_SUSPENDED');
		const reactivate = await api().post('/donors/reactivate').send({ email: donor.email, password: PASSWORD });
		expect(reactivate.status).toBe(403);
	});

	it('only an admin can lift a suspension; cancelled donations stay cancelled', async () => {
		const team = await createHospitalTeam();
		const donor = await createDonor();
		await createDonationRecord(team.hospital.id, donor);
		await api().delete(`/donors/${donor.id}`).set(team.as.admin);

		expect((await api().patch(`/donors/${donor.id}/reactivate`).set(team.as.coordinator)).status).toBe(403);
		const res = await api().patch(`/donors/${donor.id}/reactivate`).set(team.as.admin);
		expect(res.status).toBe(200);
		expect(res.body.data.status).toBe('ACTIVE');
		expect(await donationStatuses(donor.id)).toEqual(['CANCELLED']);
		expect((await api().post('/donors/login').send({ email: donor.email, password: PASSWORD })).status).toBe(200);
	});
});

describe('a donor deactivating their own account', () => {
	it('sets the account INACTIVE, cancels scheduled donations and ends the session', async () => {
		const team = await createHospitalTeam();
		const donor = await createDonor();
		const headers = asDonor(donor);
		await createDonationRecord(team.hospital.id, donor);

		const res = await api().patch(`/donors/${donor.id}/deactivate`).set(headers);
		expect(res.status).toBe(200);
		expect(res.body.data.cancelledDonations).toBe(1);
		expect(await donationStatuses(donor.id)).toEqual(['CANCELLED']);
		expect((await api().get('/me').set(headers)).status).toBe(403);

		const login = await api().post('/donors/login').send({ email: donor.email, password: PASSWORD });
		expect(login.status).toBe(403);
		expect(login.body.code).toBe('ACCOUNT_INACTIVE');
	});

	it("a donor can't deactivate someone else, and staff can't deactivate donors", async () => {
		const team = await createHospitalTeam();
		const donor = await createDonor();
		const other = await createDonor();
		expect((await api().patch(`/donors/${other.id}/deactivate`).set(asDonor(donor))).status).toBe(403);
		expect((await api().patch(`/donors/${other.id}/deactivate`).set(team.as.admin)).status).toBe(403);
		expect((await prisma.donor.findUniqueOrThrow({ where: { id: other.id } })).status).toBe('ACTIVE');
	});
});

describe('reactivating an inactive account', () => {
	it('the donor reactivates with their password and is signed in', async () => {
		const donor = await createDonor({ status: 'INACTIVE' });
		const res = await api().post('/donors/reactivate').send({ email: donor.email, password: PASSWORD });
		expect(res.status).toBe(200);
		expect(res.body.data.user.status).toBe('ACTIVE');
		expect(JSON.stringify(res.body)).not.toContain('passwordHash');
		const me = await api().get('/me').set('Authorization', `Bearer ${res.body.data.token}`);
		expect(me.status).toBe(200);
	});

	it('needs the right password, with the same answer as an unknown email', async () => {
		const donor = await createDonor({ status: 'INACTIVE' });
		const wrong = await api().post('/donors/reactivate').send({ email: donor.email, password: 'nope' });
		const unknown = await api().post('/donors/reactivate').send({ email: 'nobody@test.local', password: PASSWORD });
		expect(wrong.status).toBe(401);
		expect(unknown.body).toEqual(wrong.body);
		expect((await prisma.donor.findUniqueOrThrow({ where: { id: donor.id } })).status).toBe('INACTIVE');
	});

	it('answers 409 for an account that is already active', async () => {
		const donor = await createDonor();
		expect((await api().post('/donors/reactivate').send({ email: donor.email, password: PASSWORD })).status).toBe(409);
	});

	it('any staff member can reactivate an inactive donor', async () => {
		const team = await createHospitalTeam();
		const donor = await createDonor({ status: 'INACTIVE' });
		expect((await api().patch(`/donors/${donor.id}/reactivate`).set(team.as.coordinator)).status).toBe(200);
		expect((await api().patch(`/donors/${donor.id}/reactivate`).set(team.as.coordinator)).status).toBe(409);
	});

	it('donors cannot use the staff reactivation route', async () => {
		const donor = await createDonor();
		const other = await createDonor({ status: 'INACTIVE' });
		expect((await api().patch(`/donors/${other.id}/reactivate`).set(asDonor(donor))).status).toBe(403);
	});
});
