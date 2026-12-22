// Donor registration, verification by staff, and donors editing their profile.
// Registration is rate limited to 10 per IP per hour, so this file registers
// fewer than 10 accounts (the counter is per test file).
import { randomUUID } from 'node:crypto';
import { describe, expect, it } from 'vitest';
import {
	PASSWORD,
	api,
	asDonor,
	createDonor,
	createHospitalTeam,
	prisma,
} from './helpers.js';

const registration = (overrides: Record<string, unknown> = {}) => ({
	firstName: 'New',
	lastName: 'Donor',
	email: `new-${randomUUID()}@test.local`,
	contactPhone: '+201000000002',
	password: PASSWORD,
	...overrides,
});

describe('donor registration', () => {
	it('creates a PENDING donor who can sign in', async () => {
		const body = registration({ bloodGroup: 'A_NEGATIVE' });
		const res = await api().post('/donors/new').send(body);
		expect(res.status).toBe(200);
		expect(res.body.data).toMatchObject({
			email: body.email,
			bloodGroup: 'A_NEGATIVE',
			status: 'ACTIVE',
			verificationStatus: 'PENDING',
		});
		expect(res.body.data).not.toHaveProperty('passwordHash');

		const login = await api().post('/donors/login').send({ email: body.email, password: PASSWORD });
		expect(login.status).toBe(200);
		expect(login.body.data.token).toBeTruthy();
	});

	it('treats an empty blood group as not provided', async () => {
		const res = await api().post('/donors/new').send(registration({ bloodGroup: '' }));
		expect(res.status).toBe(200);
		expect(res.body.data.bloodGroup).toBeNull();
	});

	it('ignores fields a donor must not set', async () => {
		const res = await api()
			.post('/donors/new')
			.send(registration({ verificationStatus: 'VERIFIED', status: 'SUSPENDED', lastDonated: '2020-01-01T00:00:00Z' }));
		expect(res.status).toBe(200);
		expect(res.body.data).toMatchObject({ verificationStatus: 'PENDING', status: 'ACTIVE', lastDonated: null });
	});

	it('rejects missing fields and an invalid email', async () => {
		expect((await api().post('/donors/new').send(registration({ email: 'not-an-email' }))).status).toBe(400);
		expect((await api().post('/donors/new').send(registration({ password: '' }))).status).toBe(400);
	});

	it('answers 409 for an email already in use', async () => {
		const donor = await createDonor();
		expect((await api().post('/donors/new').send(registration({ email: donor.email }))).status).toBe(409);
	});

	it('answers 400 for an unknown blood group', async () => {
		expect((await api().post('/donors/new').send(registration({ bloodGroup: 'Z_POSITIVE' }))).status).toBe(400);
	});
});

describe('verifying a donor (staff)', () => {
	const verify = (
		headers: Record<string, string>,
		donorId: string,
		body: Record<string, unknown>,
	) => api().patch(`/donors/${donorId}/verification-status`).set(headers).send(body);

	it('a medical verifier confirms the donor and their blood group', async () => {
		const team = await createHospitalTeam();
		const donor = await createDonor({ verificationStatus: 'PENDING', bloodGroup: null });
		const res = await verify(team.as.verifier, donor.id, { status: 'VERIFIED', bloodGroup: 'B_NEGATIVE' });
		expect(res.status).toBe(200);
		const updated = await prisma.donor.findUniqueOrThrow({ where: { id: donor.id } });
		expect(updated).toMatchObject({ verificationStatus: 'VERIFIED', bloodGroup: 'B_NEGATIVE' });
	});

	it('admins can verify too; coordinators and donors cannot', async () => {
		const team = await createHospitalTeam();
		const donor = await createDonor({ verificationStatus: 'PENDING' });
		expect((await verify(team.as.coordinator, donor.id, { status: 'VERIFIED' })).status).toBe(403);
		expect((await verify(asDonor(donor), donor.id, { status: 'VERIFIED' })).status).toBe(403);
		expect((await verify(team.as.admin, donor.id, { status: 'REJECTED' })).status).toBe(200);
	});

	it('rejects an invalid status or blood group', async () => {
		const team = await createHospitalTeam();
		const donor = await createDonor({ verificationStatus: 'PENDING' });
		expect((await verify(team.as.verifier, donor.id, { status: 'PENDING' })).status).toBe(400);
		expect((await verify(team.as.verifier, donor.id, { status: 'VERIFIED', bloodGroup: 'Z' })).status).toBe(400);
	});

	it('does not return the password hash', async () => {
		const team = await createHospitalTeam();
		const donor = await createDonor({ verificationStatus: 'PENDING' });
		const res = await verify(team.as.verifier, donor.id, { status: 'VERIFIED' });
		expect(res.status).toBe(200);
		expect(res.body.data).not.toHaveProperty('passwordHash');
	});

	it('answers 404 for an unknown or malformed donor id', async () => {
		const team = await createHospitalTeam();
		const unknown = await verify(team.as.verifier, '00000000-0000-4000-8000-000000000000', { status: 'VERIFIED' });
		expect(unknown.status).toBe(404);
		const malformed = await verify(team.as.verifier, 'not-a-uuid', { status: 'VERIFIED' });
		expect(malformed.status).toBe(404);
	});
});

describe('a donor editing their profile', () => {
	const edit = (donor: { id: string; email: string }, body: Record<string, unknown>, id = donor.id) =>
		api().post(`/donors/edit/${id}`).set(asDonor(donor)).send(body);

	it('changes the allowed fields and ignores the rest', async () => {
		const donor = await createDonor({ verificationStatus: 'PENDING', bloodGroup: null });
		const res = await edit(donor, {
			firstName: '  Renamed ',
			bloodGroup: 'AB_POSITIVE',
			email: 'hijack@test.local',
			verificationStatus: 'VERIFIED',
			status: 'SUSPENDED',
		});
		expect(res.status).toBe(200);
		const updated = await prisma.donor.findUniqueOrThrow({ where: { id: donor.id } });
		expect(updated).toMatchObject({
			firstName: 'Renamed',
			bloodGroup: 'AB_POSITIVE',
			email: donor.email,
			verificationStatus: 'PENDING',
			status: 'ACTIVE',
		});
		expect(res.body.data).not.toHaveProperty('passwordHash');
	});

	it('locks the blood group once it is verified', async () => {
		const donor = await createDonor({ verificationStatus: 'VERIFIED', bloodGroup: 'O_POSITIVE' });
		expect((await edit(donor, { bloodGroup: 'A_POSITIVE' })).status).toBe(409);
		// Sending the same value back (as a profile form does) is fine.
		expect((await edit(donor, { bloodGroup: 'O_POSITIVE', lastName: 'Same' })).status).toBe(200);
		expect((await prisma.donor.findUniqueOrThrow({ where: { id: donor.id } })).bloodGroup).toBe('O_POSITIVE');
	});

	it("a donor can't edit another donor", async () => {
		const donor = await createDonor();
		const other = await createDonor();
		expect((await edit(donor, { firstName: 'Hacked' }, other.id)).status).toBe(403);
		expect((await prisma.donor.findUniqueOrThrow({ where: { id: other.id } })).firstName).toBe('Test');
	});

	it('rejects an empty update and invalid values', async () => {
		const donor = await createDonor({ verificationStatus: 'PENDING' });
		expect((await edit(donor, {})).status).toBe(400);
		expect((await edit(donor, { firstName: '   ' })).status).toBe(400);
		expect((await edit(donor, { bloodGroup: 'Z_POSITIVE' })).status).toBe(400);
	});
});

describe('reading donors', () => {
	it('staff can list donors and the list has no password hashes', async () => {
		const team = await createHospitalTeam();
		await createDonor();
		const res = await api().get('/donors').set(team.as.coordinator);
		expect(res.status).toBe(200);
		expect(res.body.data).toHaveLength(1);
		expect(res.body.data[0]).not.toHaveProperty('passwordHash');
	});
});
