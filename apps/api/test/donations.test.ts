// Donations: staff scheduling them (POST /donations/new), donors accepting a
// blood request (POST /requests/:id/accept), the 56-day rule, and the status
// machine SCHEDULED -> COLLECTED -> VERIFIED | REJECTED | EXPIRED, where
// VERIFIED adds the units to the hospital's inventory.
import { describe, expect, it } from 'vitest';
import {
	api,
	asDonor,
	createBloodRequestRecord,
	createDonationRecord,
	createDonor,
	createHospitalTeam,
	daysFromNow,
	getStock,
	prisma,
} from './helpers.js';

type Team = Awaited<ReturnType<typeof createHospitalTeam>>;

const schedule = (
	team: Team,
	body: Record<string, unknown>,
	as: 'admin' | 'verifier' | 'coordinator' = 'coordinator',
) =>
	api()
		.post('/donations/new')
		.set(team.as[as])
		.send({ component: 'RED_CELLS', units: 1, expiresAt: daysFromNow(35).toISOString(), ...body });

const setStatus = (
	team: Team,
	id: string,
	status: string,
	as: 'admin' | 'verifier' | 'coordinator' = 'verifier',
) => api().patch(`/donations/${id}/status`).set(team.as[as]).send({ status });

describe('scheduling a donation (staff)', () => {
	it('schedules a donation for an active, verified donor at the caller\'s hospital', async () => {
		const team = await createHospitalTeam();
		const donor = await createDonor({ bloodGroup: 'B_POSITIVE' });

		const res = await schedule(team, { donorId: donor.id, units: 2 });
		expect(res.status).toBe(201);
		expect(res.body.data).toMatchObject({
			status: 'SCHEDULED',
			hospitalId: team.hospital.id,
			bloodGroup: 'B_POSITIVE',
			units: 2,
		});
		expect(res.body.data.scheduledAt).toBeTruthy();
	});

	it('donors cannot schedule donations', async () => {
		const donor = await createDonor();
		const res = await api()
			.post('/donations/new')
			.set(asDonor(donor))
			.send({ donorId: donor.id, component: 'RED_CELLS', units: 1, expiresAt: daysFromNow(35).toISOString() });
		expect(res.status).toBe(403);
	});

	it.each([
		['pending verification', { verificationStatus: 'PENDING' as const }],
		['rejected', { verificationStatus: 'REJECTED' as const }],
		['without a blood group', { bloodGroup: null }],
		['suspended', { status: 'SUSPENDED' as const }],
		['inactive', { status: 'INACTIVE' as const }],
	])('refuses a donor who is %s', async (_label, donorOptions) => {
		const team = await createHospitalTeam();
		const donor = await createDonor(donorOptions);
		expect((await schedule(team, { donorId: donor.id })).status).toBe(409);
	});

	it('answers 404 for an unknown donor', async () => {
		const team = await createHospitalTeam();
		expect((await schedule(team, { donorId: '00000000-0000-4000-8000-000000000000' })).status).toBe(404);
	});

	it.each([
		['units of 0', { units: 0 }],
		['an unknown component', { component: 'BONE_MARROW' }],
		['no expiry date', { expiresAt: undefined }],
		['an expiry date in the past', { expiresAt: daysFromNow(-1).toISOString() }],
	])('rejects %s', async (_label, body) => {
		const team = await createHospitalTeam();
		const donor = await createDonor();
		expect((await schedule(team, { donorId: donor.id, ...body })).status).toBe(400);
	});

	describe('linked to a blood request', () => {
		it('accepts an open, compatible request of the same hospital', async () => {
			const team = await createHospitalTeam();
			const donor = await createDonor({ bloodGroup: 'O_NEGATIVE' });
			const request = await createBloodRequestRecord(team.hospital.id, { bloodGroup: 'A_POSITIVE' });
			const res = await schedule(team, { donorId: donor.id, requestId: request.id });
			expect(res.status).toBe(201);
			expect(res.body.data.requestId).toBe(request.id);
		});

		it.each([
			['an incompatible blood group', async (team: Team) =>
				createBloodRequestRecord(team.hospital.id, { bloodGroup: 'O_NEGATIVE' })],
			['a different component', async (team: Team) =>
				createBloodRequestRecord(team.hospital.id, { component: 'PLASMA' })],
			['a fulfilled request', async (team: Team) =>
				createBloodRequestRecord(team.hospital.id, { status: 'FULFILLED' })],
			['another hospital\'s request', async () =>
				createBloodRequestRecord((await createHospitalTeam('Other')).hospital.id)],
		])('refuses %s', async (_label, makeRequest) => {
			const team = await createHospitalTeam();
			// An A+ donor can't give red cells to an O- patient.
			const donor = await createDonor({ bloodGroup: 'A_POSITIVE' });
			const request = await makeRequest(team);
			expect((await schedule(team, { donorId: donor.id, requestId: request.id })).status).toBe(400);
		});
	});
});

describe('the 56-day rule', () => {
	it('blocks scheduling within 56 days of the last donation, and says when', async () => {
		const team = await createHospitalTeam();
		const donor = await createDonor({ lastDonated: daysFromNow(-10) });
		const res = await schedule(team, { donorId: donor.id });
		expect(res.status).toBe(409);
		expect(res.body.message).toContain(daysFromNow(46).toISOString().slice(0, 10));
	});

	it('allows scheduling after 56 days', async () => {
		const team = await createHospitalTeam();
		const donor = await createDonor({ lastDonated: daysFromNow(-57) });
		expect((await schedule(team, { donorId: donor.id })).status).toBe(201);
	});

	it('blocks a donor from accepting a request within 56 days', async () => {
		const team = await createHospitalTeam();
		const donor = await createDonor({ lastDonated: daysFromNow(-55) });
		const request = await createBloodRequestRecord(team.hospital.id);
		expect((await api().post(`/requests/${request.id}/accept`).set(asDonor(donor))).status).toBe(409);
	});

	it('collecting a donation starts the 56 days', async () => {
		const team = await createHospitalTeam();
		const donor = await createDonor();
		const donation = await createDonationRecord(team.hospital.id, donor);

		const res = await setStatus(team, donation.id, 'COLLECTED', 'coordinator');
		expect(res.status).toBe(200);
		const updated = await prisma.donor.findUniqueOrThrow({ where: { id: donor.id } });
		expect(updated.lastDonated).not.toBeNull();
		expect((await schedule(team, { donorId: donor.id })).status).toBe(409);
	});
});

describe('donation status changes', () => {
	it('SCHEDULED -> COLLECTED -> VERIFIED adds the units to inventory', async () => {
		const team = await createHospitalTeam();
		const donor = await createDonor({ bloodGroup: 'AB_NEGATIVE' });
		const donation = await createDonationRecord(team.hospital.id, donor, { component: 'PLASMA', units: 2 });

		const collected = await setStatus(team, donation.id, 'COLLECTED', 'coordinator');
		expect(collected.status).toBe(200);
		expect(collected.body.data.collectedAt).toBeTruthy();
		expect((await getStock(team.hospital.id, 'AB_NEGATIVE', 'PLASMA')).availableUnits).toBe(0);

		const verified = await setStatus(team, donation.id, 'VERIFIED');
		expect(verified.status).toBe(200);
		expect(verified.body.data.verifiedAt).toBeTruthy();
		expect((await getStock(team.hospital.id, 'AB_NEGATIVE', 'PLASMA')).availableUnits).toBe(2);
	});

	it('only a medical verifier or an admin can verify, reject or expire', async () => {
		const team = await createHospitalTeam();
		const donor = await createDonor();
		const donation = await createDonationRecord(team.hospital.id, donor, { status: 'COLLECTED' });

		for (const status of ['VERIFIED', 'REJECTED', 'EXPIRED']) {
			expect((await setStatus(team, donation.id, status, 'coordinator')).status).toBe(403);
		}
		expect((await setStatus(team, donation.id, 'VERIFIED', 'admin')).status).toBe(200);
	});

	it('refuses transitions outside the state machine', async () => {
		const team = await createHospitalTeam();
		const donor = await createDonor();
		const scheduled = await createDonationRecord(team.hospital.id, donor);
		const verified = await createDonationRecord(team.hospital.id, donor, { status: 'VERIFIED' });
		const rejected = await createDonationRecord(team.hospital.id, donor, { status: 'REJECTED' });
		const cancelled = await createDonationRecord(team.hospital.id, donor, { status: 'CANCELLED' });

		expect((await setStatus(team, scheduled.id, 'VERIFIED')).status).toBe(409);
		expect((await setStatus(team, scheduled.id, 'EXPIRED')).status).toBe(409);
		expect((await setStatus(team, verified.id, 'REJECTED')).status).toBe(409);
		expect((await setStatus(team, rejected.id, 'COLLECTED')).status).toBe(409);
		expect((await setStatus(team, cancelled.id, 'COLLECTED')).status).toBe(409);
		// SCHEDULED and CANCELLED can't be set through this endpoint at all.
		expect((await setStatus(team, scheduled.id, 'CANCELLED')).status).toBe(400);
	});

	it('a scheduled or collected donation can be rejected, without touching inventory', async () => {
		const team = await createHospitalTeam();
		const donor = await createDonor();
		const scheduled = await createDonationRecord(team.hospital.id, donor);
		const collected = await createDonationRecord(team.hospital.id, donor, { status: 'COLLECTED' });

		expect((await setStatus(team, scheduled.id, 'REJECTED')).status).toBe(200);
		expect((await setStatus(team, collected.id, 'REJECTED')).status).toBe(200);
		expect((await getStock(team.hospital.id, 'O_NEGATIVE', 'RED_CELLS')).availableUnits).toBe(0);
	});

	it('verifying needs a future expiry date, and changes nothing otherwise', async () => {
		const team = await createHospitalTeam();
		const donor = await createDonor();
		const donation = await createDonationRecord(team.hospital.id, donor, {
			status: 'COLLECTED',
			expiresAt: daysFromNow(-1),
		});

		expect((await setStatus(team, donation.id, 'VERIFIED')).status).toBe(409);
		expect((await prisma.donation.findUniqueOrThrow({ where: { id: donation.id } })).status).toBe('COLLECTED');
		expect((await getStock(team.hospital.id, 'O_NEGATIVE', 'RED_CELLS')).availableUnits).toBe(0);
	});

	it('only a collected donation past its expiry date can be marked expired', async () => {
		const team = await createHospitalTeam();
		const donor = await createDonor();
		const fresh = await createDonationRecord(team.hospital.id, donor, { status: 'COLLECTED' });
		const stale = await createDonationRecord(team.hospital.id, donor, {
			status: 'COLLECTED',
			expiresAt: daysFromNow(-1),
		});

		expect((await setStatus(team, fresh.id, 'EXPIRED')).status).toBe(409);
		const res = await setStatus(team, stale.id, 'EXPIRED');
		expect(res.status).toBe(200);
		expect(res.body.data.expiredAt).toBeTruthy();
	});

	it('verifying the same donation twice at once adds the units only once', async () => {
		const team = await createHospitalTeam();
		const donor = await createDonor();
		const donation = await createDonationRecord(team.hospital.id, donor, { status: 'COLLECTED', units: 3 });

		const results = await Promise.all([
			setStatus(team, donation.id, 'VERIFIED'),
			setStatus(team, donation.id, 'VERIFIED', 'admin'),
			setStatus(team, donation.id, 'VERIFIED'),
		]);
		expect(results.filter((r) => r.status === 200)).toHaveLength(1);
		expect(results.filter((r) => r.status === 409)).toHaveLength(2);
		expect((await getStock(team.hospital.id, 'O_NEGATIVE', 'RED_CELLS')).availableUnits).toBe(3);
	});

	it("staff can't change another hospital's donation", async () => {
		const a = await createHospitalTeam('A');
		const b = await createHospitalTeam('B');
		const donor = await createDonor();
		const donation = await createDonationRecord(b.hospital.id, donor, { status: 'COLLECTED' });

		expect((await setStatus(a, donation.id, 'VERIFIED')).status).toBe(404);
		expect((await getStock(a.hospital.id, 'O_NEGATIVE', 'RED_CELLS')).availableUnits).toBe(0);
		expect((await getStock(b.hospital.id, 'O_NEGATIVE', 'RED_CELLS')).availableUnits).toBe(0);
	});

	it('donors cannot change donation status', async () => {
		const team = await createHospitalTeam();
		const donor = await createDonor();
		const donation = await createDonationRecord(team.hospital.id, donor);
		const res = await api().patch(`/donations/${donation.id}/status`).set(asDonor(donor)).send({ status: 'COLLECTED' });
		expect(res.status).toBe(403);
	});
});

describe('who sees which donations', () => {
	it('donors see only their own; staff see only their hospital\'s', async () => {
		const a = await createHospitalTeam('A');
		const b = await createHospitalTeam('B');
		const donor = await createDonor();
		const other = await createDonor();
		const mine = await createDonationRecord(a.hospital.id, donor);
		const theirs = await createDonationRecord(b.hospital.id, other);

		const donorList = await api().get('/donations').set(asDonor(donor));
		expect(donorList.body.data.map((d: { id: string }) => d.id)).toEqual([mine.id]);
		expect((await api().get(`/donations/${theirs.id}`).set(asDonor(donor))).status).toBe(404);

		const staffList = await api().get('/donations').set(a.as.coordinator);
		expect(staffList.body.data.map((d: { id: string }) => d.id)).toEqual([mine.id]);
		expect((await api().get(`/donations/${theirs.id}`).set(a.as.coordinator)).status).toBe(404);
	});
});

describe('a donor accepting a blood request', () => {
	const accept = (donor: { id: string; email: string }, requestId: string) =>
		api().post(`/requests/${requestId}/accept`).set(asDonor(donor));

	it('schedules one unit at the request\'s hospital', async () => {
		const team = await createHospitalTeam();
		const donor = await createDonor({ bloodGroup: 'O_POSITIVE' });
		const request = await createBloodRequestRecord(team.hospital.id, { bloodGroup: 'A_POSITIVE', units: 4 });

		const res = await accept(donor, request.id);
		expect(res.status).toBe(201);
		expect(res.body.data).toMatchObject({
			status: 'SCHEDULED',
			requestId: request.id,
			hospitalId: team.hospital.id,
			donorId: donor.id,
			bloodGroup: 'O_POSITIVE',
			units: 1,
		});
	});

	it('refuses an incompatible, unverified or closed match', async () => {
		const team = await createHospitalTeam();
		const request = await createBloodRequestRecord(team.hospital.id, { bloodGroup: 'O_NEGATIVE' });
		const closed = await createBloodRequestRecord(team.hospital.id, { status: 'CANCELLED' });

		expect((await accept(await createDonor({ bloodGroup: 'A_NEGATIVE' }), request.id)).status).toBe(409);
		expect((await accept(await createDonor({ verificationStatus: 'PENDING' }), request.id)).status).toBe(409);
		expect((await accept(await createDonor(), closed.id)).status).toBe(409);
		expect((await accept(await createDonor(), '00000000-0000-4000-8000-000000000000')).status).toBe(404);
	});

	it('a donor can accept the same request only once', async () => {
		const team = await createHospitalTeam();
		const donor = await createDonor();
		const request = await createBloodRequestRecord(team.hospital.id);

		expect((await accept(donor, request.id)).status).toBe(201);
		expect((await accept(donor, request.id)).status).toBe(409);
		expect(await prisma.donation.count({ where: { donorId: donor.id } })).toBe(1);
	});

	it('a cancelled donation does not block accepting again', async () => {
		const team = await createHospitalTeam();
		const donor = await createDonor();
		const request = await createBloodRequestRecord(team.hospital.id);
		await createDonationRecord(team.hospital.id, donor, { status: 'CANCELLED', requestId: request.id });

		expect((await accept(donor, request.id)).status).toBe(201);
	});

	it('staff cannot accept requests', async () => {
		const team = await createHospitalTeam();
		const request = await createBloodRequestRecord(team.hospital.id);
		expect((await api().post(`/requests/${request.id}/accept`).set(team.as.coordinator)).status).toBe(403);
	});
});
