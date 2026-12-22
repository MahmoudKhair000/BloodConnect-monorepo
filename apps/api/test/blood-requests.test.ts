// The blood request state machine: PENDING -> FULFILLED | CANCELLED, and
// fulfilling takes the units out of the hospital's inventory.
import { describe, expect, it } from 'vitest';
import {
	api,
	asDonor,
	createDonor,
	createHospitalTeam,
	getStock,
	prisma,
	setStock,
} from './helpers.js';

type Team = Awaited<ReturnType<typeof createHospitalTeam>>;

const createRequest = async (
	team: Team,
	overrides: Partial<{ bloodGroup: string; component: string; units: number }> = {},
) => {
	const res = await api()
		.post('/requests/new')
		.set(team.as.coordinator)
		.send({
			patientName: 'Jane Patient',
			bloodGroup: 'O_NEGATIVE',
			component: 'RED_CELLS',
			units: 2,
			hospitalId: team.hospital.id,
			...overrides,
		});
	expect(res.status).toBe(201);
	return res.body.data as { id: string; status: string };
};

const setStatus = (team: Team, id: string, status: string) =>
	api().patch(`/requests/${id}/${status}`).set(team.as.coordinator);

describe('blood requests', () => {
	it('a new request is PENDING', async () => {
		const team = await createHospitalTeam();
		const request = await createRequest(team);
		expect(request.status).toBe('PENDING');
	});

	it('rejects invalid input', async () => {
		const team = await createHospitalTeam();
		const res = await api()
			.post('/requests/new')
			.set(team.as.coordinator)
			.send({ patientName: 'P', bloodGroup: 'Z_POSITIVE', component: 'RED_CELLS', units: 1, hospitalId: team.hospital.id });
		expect(res.status).toBe(400);
	});

	it('fulfilling needs enough matching stock and leaves everything unchanged otherwise', async () => {
		const team = await createHospitalTeam();
		await setStock(team.hospital.id, 'O_NEGATIVE', 'RED_CELLS', 1);
		const request = await createRequest(team, { units: 2 });

		const res = await setStatus(team, request.id, 'FULFILLED');
		expect(res.status).toBe(409);
		expect((await getStock(team.hospital.id, 'O_NEGATIVE', 'RED_CELLS')).availableUnits).toBe(1);
		expect((await prisma.bloodRequest.findUniqueOrThrow({ where: { id: request.id } })).status).toBe('PENDING');
	});

	it('fulfilling takes the units out of inventory and records the time', async () => {
		const team = await createHospitalTeam();
		await setStock(team.hospital.id, 'O_NEGATIVE', 'RED_CELLS', 5);
		const request = await createRequest(team, { units: 2 });

		const res = await setStatus(team, request.id, 'FULFILLED');
		expect(res.status).toBe(200);
		expect(res.body.data.status).toBe('FULFILLED');
		expect(res.body.data.fulfilledAt).toBeTruthy();
		expect((await getStock(team.hospital.id, 'O_NEGATIVE', 'RED_CELLS')).availableUnits).toBe(3);
	});

	it('fulfilling can draw on compatible blood groups', async () => {
		const team = await createHospitalTeam();
		// An A+ patient can receive O- red cells.
		await setStock(team.hospital.id, 'O_NEGATIVE', 'RED_CELLS', 3);
		const request = await createRequest(team, { bloodGroup: 'A_POSITIVE', units: 2 });

		expect((await setStatus(team, request.id, 'FULFILLED')).status).toBe(200);
		expect((await getStock(team.hospital.id, 'O_NEGATIVE', 'RED_CELLS')).availableUnits).toBe(1);
	});

	it('a PENDING request can be cancelled, without touching inventory', async () => {
		const team = await createHospitalTeam();
		await setStock(team.hospital.id, 'O_NEGATIVE', 'RED_CELLS', 5);
		const request = await createRequest(team);

		const res = await setStatus(team, request.id, 'CANCELLED');
		expect(res.status).toBe(200);
		expect(res.body.data.cancelledAt).toBeTruthy();
		expect((await getStock(team.hospital.id, 'O_NEGATIVE', 'RED_CELLS')).availableUnits).toBe(5);
	});

	it('FULFILLED and CANCELLED are final', async () => {
		const team = await createHospitalTeam();
		await setStock(team.hospital.id, 'O_NEGATIVE', 'RED_CELLS', 5);
		const fulfilled = await createRequest(team);
		const cancelled = await createRequest(team);
		await setStatus(team, fulfilled.id, 'FULFILLED');
		await setStatus(team, cancelled.id, 'CANCELLED');

		expect((await setStatus(team, fulfilled.id, 'CANCELLED')).status).toBe(409);
		expect((await setStatus(team, fulfilled.id, 'PENDING')).status).toBe(409);
		expect((await setStatus(team, cancelled.id, 'FULFILLED')).status).toBe(409);
		expect((await getStock(team.hospital.id, 'O_NEGATIVE', 'RED_CELLS')).availableUnits).toBe(3);
	});

	it('fulfilling the same request twice at once deducts inventory only once', async () => {
		const team = await createHospitalTeam();
		await setStock(team.hospital.id, 'O_NEGATIVE', 'RED_CELLS', 10);
		const request = await createRequest(team, { units: 2 });

		const results = await Promise.all([
			setStatus(team, request.id, 'FULFILLED'),
			setStatus(team, request.id, 'FULFILLED'),
			setStatus(team, request.id, 'FULFILLED'),
		]);
		expect(results.filter((r) => r.status === 200)).toHaveLength(1);
		expect(results.filter((r) => r.status === 409)).toHaveLength(2);
		expect((await getStock(team.hospital.id, 'O_NEGATIVE', 'RED_CELLS')).availableUnits).toBe(8);
	});

	it("staff can't change another hospital's request", async () => {
		const a = await createHospitalTeam('A');
		const b = await createHospitalTeam('B');
		const request = await createRequest(b);
		expect((await setStatus(a, request.id, 'CANCELLED')).status).toBe(404);
	});

	it('donors see requests without the patient name', async () => {
		const team = await createHospitalTeam();
		await createRequest(team);
		const donor = await createDonor();

		const asDonorRes = await api().get('/requests').set(asDonor(donor));
		expect(asDonorRes.status).toBe(200);
		expect(asDonorRes.body.data[0]).not.toHaveProperty('patientName');

		const asStaffRes = await api().get('/requests').set(team.as.coordinator);
		expect(asStaffRes.body.data[0].patientName).toBe('Jane Patient');
	});
});
