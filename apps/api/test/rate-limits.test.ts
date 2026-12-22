// Rate limits. The counters live in memory and each test file gets a fresh
// copy, so this file's counts start at zero. Requests from supertest come from
// loopback, which the app trusts to send X-Forwarded-For, so a test can act as
// different client IPs.
import { randomUUID } from 'node:crypto';
import { describe, expect, it } from 'vitest';
import { PASSWORD, api, createDonor, createHospital, createStaff } from './helpers.js';

const uniqueEmail = () => `limit-${randomUUID()}@test.local`;

describe('sign-in limit: 10 failed attempts per IP and email in 15 minutes', () => {
	it('blocks the 11th failed staff login', async () => {
		const email = uniqueEmail();
		for (let i = 0; i < 10; i++) {
			const res = await api().post('/staff/login').set('X-Forwarded-For', '203.0.113.1').send({ email, password: 'wrong' });
			expect(res.status).toBe(401);
		}
		const blocked = await api().post('/staff/login').set('X-Forwarded-For', '203.0.113.1').send({ email, password: 'wrong' });
		expect(blocked.status).toBe(429);
		expect(blocked.body.ok).toBe(false);
	});

	it('blocks even the right password once the limit is hit', async () => {
		const donor = await createDonor();
		for (let i = 0; i < 10; i++) {
			await api().post('/donors/login').set('X-Forwarded-For', '203.0.113.2').send({ email: donor.email, password: 'wrong' });
		}
		const res = await api().post('/donors/login').set('X-Forwarded-For', '203.0.113.2').send({ email: donor.email, password: PASSWORD });
		expect(res.status).toBe(429);
	});

	it('counts each email and each IP separately', async () => {
		const email = uniqueEmail();
		for (let i = 0; i < 10; i++) {
			await api().post('/staff/login').set('X-Forwarded-For', '203.0.113.3').send({ email, password: 'wrong' });
		}
		// Same IP, another email: still allowed.
		const otherEmail = await api().post('/staff/login').set('X-Forwarded-For', '203.0.113.3').send({ email: uniqueEmail(), password: 'wrong' });
		expect(otherEmail.status).toBe(401);
		// Same email, another IP: still allowed.
		const otherIp = await api().post('/staff/login').set('X-Forwarded-For', '203.0.113.4').send({ email, password: 'wrong' });
		expect(otherIp.status).toBe(401);
	});

	it('does not count successful sign-ins', async () => {
		const hospital = await createHospital();
		const admin = await createStaff(hospital.id, 'HOSPITAL_ADMIN');
		for (let i = 0; i < 12; i++) {
			const res = await api().post('/staff/login').set('X-Forwarded-For', '203.0.113.5').send({ email: admin.email, password: PASSWORD });
			expect(res.status).toBe(200);
		}
	});

	it('also covers donor self-reactivation', async () => {
		const email = uniqueEmail();
		for (let i = 0; i < 10; i++) {
			await api().post('/donors/reactivate').set('X-Forwarded-For', '203.0.113.6').send({ email, password: 'wrong' });
		}
		const res = await api().post('/donors/reactivate').set('X-Forwarded-For', '203.0.113.6').send({ email, password: 'wrong' });
		expect(res.status).toBe(429);
	});
});

describe('registration limit: 10 accounts per IP per hour', () => {
	it('blocks the 11th registration from one IP but not from another', async () => {
		const register = (ip: string) =>
			api()
				.post('/donors/new')
				.set('X-Forwarded-For', ip)
				.send({ firstName: 'A', lastName: 'B', email: uniqueEmail(), contactPhone: '1', password: PASSWORD });

		for (let i = 0; i < 10; i++) {
			expect((await register('198.51.100.1')).status).toBe(200);
		}
		expect((await register('198.51.100.1')).status).toBe(429);
		expect((await register('198.51.100.2')).status).toBe(200);
	});
});
