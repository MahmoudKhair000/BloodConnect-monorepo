import { describe, expect, it } from 'vitest';
import { api, createHospitalTeam, getStock, setStock } from './helpers.js';

const ROW = { bloodGroup: 'O_NEGATIVE', component: 'RED_CELLS' } as const;

const adjust = (
	team: Awaited<ReturnType<typeof createHospitalTeam>>,
	operation: string,
	units: number,
) =>
	api()
		.post(`/hospitals/${team.hospital.id}/inventory/adjust`)
		.set(team.as.admin)
		.send({ ...ROW, units, operation });

describe('inventory adjustments', () => {
	it('ADD, RESERVE, RELEASE and REMOVE move units between available and reserved', async () => {
		const team = await createHospitalTeam();

		expect((await adjust(team, 'ADD', 10)).body.data).toMatchObject({ availableUnits: 10, reservedUnits: 0 });
		expect((await adjust(team, 'RESERVE', 4)).body.data).toMatchObject({ availableUnits: 6, reservedUnits: 4 });
		expect((await adjust(team, 'RELEASE', 1)).body.data).toMatchObject({ availableUnits: 7, reservedUnits: 3 });
		expect((await adjust(team, 'REMOVE', 7)).body.data).toMatchObject({ availableUnits: 0, reservedUnits: 3 });
	});

	it('refuses to go below zero', async () => {
		const team = await createHospitalTeam();
		await setStock(team.hospital.id, ROW.bloodGroup, ROW.component, 2, 1);

		expect((await adjust(team, 'REMOVE', 3)).status).toBe(409);
		expect((await adjust(team, 'RESERVE', 3)).status).toBe(409);
		expect((await adjust(team, 'RELEASE', 2)).status).toBe(409);
		expect(await getStock(team.hospital.id, ROW.bloodGroup, ROW.component)).toMatchObject({
			availableUnits: 2,
			reservedUnits: 1,
		});
	});

	it('rejects invalid input', async () => {
		const team = await createHospitalTeam();
		expect((await adjust(team, 'ADD', 0)).status).toBe(400);
		expect((await adjust(team, 'ADD', -1)).status).toBe(400);
		expect((await adjust(team, 'ADD', 1.5)).status).toBe(400);
		expect((await adjust(team, 'STEAL', 1)).status).toBe(400);
	});

	it('only admins can adjust', async () => {
		const team = await createHospitalTeam();
		const res = await api()
			.post(`/hospitals/${team.hospital.id}/inventory/adjust`)
			.set(team.as.coordinator)
			.send({ ...ROW, units: 1, operation: 'ADD' });
		expect(res.status).toBe(403);
	});

	it('concurrent removals never take more than is available', async () => {
		const team = await createHospitalTeam();
		await setStock(team.hospital.id, ROW.bloodGroup, ROW.component, 5);

		const results = await Promise.all(Array.from({ length: 12 }, () => adjust(team, 'REMOVE', 1)));
		const statuses = results.map((r) => r.status).sort();

		expect(statuses.filter((s) => s === 200)).toHaveLength(5);
		expect(statuses.filter((s) => s === 409)).toHaveLength(7);
		expect((await getStock(team.hospital.id, ROW.bloodGroup, ROW.component)).availableUnits).toBe(0);
	});

	it('concurrent additions are all counted', async () => {
		const team = await createHospitalTeam();
		const results = await Promise.all(Array.from({ length: 10 }, () => adjust(team, 'ADD', 3)));
		expect(results.every((r) => r.status === 200)).toBe(true);
		expect((await getStock(team.hospital.id, ROW.bloodGroup, ROW.component)).availableUnits).toBe(30);
	});
});
