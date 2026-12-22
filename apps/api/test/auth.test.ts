import jwt from 'jsonwebtoken';
import { describe, expect, it } from 'vitest';
import {
	PASSWORD,
	api,
	asDonor,
	asStaff,
	createDonor,
	createHospital,
	createStaff,
	prisma,
} from './helpers.js';

describe('auth middleware', () => {
	it('answers 401 without a bearer token', async () => {
		const res = await api().get('/me');
		expect(res.status).toBe(401);
		expect(res.body.ok).toBe(false);
	});

	it('answers 401 for a token signed with another secret', async () => {
		const hospital = await createHospital();
		const admin = await createStaff(hospital.id, 'HOSPITAL_ADMIN');
		const forged = jwt.sign(
			{ id: admin.id, email: admin.email, type: 'staffMember' },
			'not-the-real-secret',
		);
		const res = await api().get('/me').set('Authorization', `Bearer ${forged}`);
		expect(res.status).toBe(401);
	});

	it('answers 401 for a token signed with another algorithm, even with the right secret', async () => {
		const donor = await createDonor();
		const hs512 = jwt.sign(
			{ id: donor.id, email: donor.email, type: 'donor' },
			process.env.JWT_SECRET as string,
			{ algorithm: 'HS512' },
		);
		expect((await api().get('/me').set('Authorization', `Bearer ${hs512}`)).status).toBe(401);
	});

	it('answers 401 for an unsigned ("alg": "none") token', async () => {
		const donor = await createDonor();
		const encode = (part: object) => Buffer.from(JSON.stringify(part)).toString('base64url');
		const unsigned = `${encode({ alg: 'none', typ: 'JWT' })}.${encode({ id: donor.id, email: donor.email, type: 'donor' })}.`;
		expect((await api().get('/me').set('Authorization', `Bearer ${unsigned}`)).status).toBe(401);
	});

	it('answers 401 for an expired token, with a sign-in-again message', async () => {
		const donor = await createDonor();
		const expired = jwt.sign(
			{ id: donor.id, email: donor.email, type: 'donor', exp: Math.floor(Date.now() / 1000) - 60 },
			process.env.JWT_SECRET as string,
		);
		const res = await api().get('/me').set('Authorization', `Bearer ${expired}`);
		expect(res.status).toBe(401);
		expect(res.body.message).toMatch(/expired/i);
	});

	it('answers 401 when the account no longer exists', async () => {
		const donor = await createDonor();
		const headers = asDonor(donor);
		await prisma.donor.delete({ where: { id: donor.id } });
		const res = await api().get('/me').set(headers);
		expect(res.status).toBe(401);
	});

	it('answers 403 for a valid token of a suspended account', async () => {
		const hospital = await createHospital();
		const coordinator = await createStaff(hospital.id, 'COORDINATOR', { status: 'SUSPENDED' });
		const res = await api().get('/me').set(asStaff(coordinator));
		expect(res.status).toBe(403);
	});

	it('GET /me returns the account without its password hash', async () => {
		const donor = await createDonor({ bloodGroup: 'A_POSITIVE' });
		const res = await api().get('/me').set(asDonor(donor));
		expect(res.status).toBe(200);
		expect(res.body.data).toMatchObject({ id: donor.id, type: 'donor', bloodGroup: 'A_POSITIVE' });
		expect(res.body.data).not.toHaveProperty('passwordHash');
	});
});

describe('staff login', () => {
	it('signs in with the right password and never returns the hash', async () => {
		const hospital = await createHospital();
		const admin = await createStaff(hospital.id, 'HOSPITAL_ADMIN');
		const res = await api().post('/staff/login').send({ email: admin.email, password: PASSWORD });
		expect(res.status).toBe(200);
		expect(typeof res.body.token).toBe('string');
		expect(res.body.user).toMatchObject({ id: admin.id, role: 'HOSPITAL_ADMIN' });
		expect(JSON.stringify(res.body)).not.toContain(admin.passwordHash);
		expect(jwt.decode(res.body.token, { complete: true })?.header.alg).toBe('HS256');

		// The token it hands out works on the API.
		const me = await api().get('/me').set('Authorization', `Bearer ${res.body.token}`);
		expect(me.status).toBe(200);
	});

	it('gives the same answer for an unknown email and a wrong password', async () => {
		const hospital = await createHospital();
		const admin = await createStaff(hospital.id, 'HOSPITAL_ADMIN');
		const wrongPassword = await api()
			.post('/staff/login')
			.send({ email: admin.email, password: 'wrong-password' });
		const unknownEmail = await api()
			.post('/staff/login')
			.send({ email: 'nobody@test.local', password: PASSWORD });
		expect(wrongPassword.status).toBe(401);
		expect(unknownEmail.status).toBe(401);
		expect(unknownEmail.body).toEqual(wrongPassword.body);
	});

	it('refuses a suspended staff account with a code', async () => {
		const hospital = await createHospital();
		const coordinator = await createStaff(hospital.id, 'COORDINATOR', { status: 'SUSPENDED' });
		const res = await api()
			.post('/staff/login')
			.send({ email: coordinator.email, password: PASSWORD });
		expect(res.status).toBe(403);
		expect(res.body.code).toBe('ACCOUNT_SUSPENDED');
		expect(res.body).not.toHaveProperty('token');
	});
});

describe('donor login', () => {
	it('gives the same answer for an unknown email and a wrong password', async () => {
		const donor = await createDonor();
		const wrongPassword = await api()
			.post('/donors/login')
			.send({ email: donor.email, password: 'wrong-password' });
		const unknownEmail = await api()
			.post('/donors/login')
			.send({ email: 'nobody@test.local', password: PASSWORD });
		expect(wrongPassword.status).toBe(401);
		expect(unknownEmail.status).toBe(401);
		expect(unknownEmail.body).toEqual(wrongPassword.body);
	});
});
