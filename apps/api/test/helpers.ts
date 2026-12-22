// Test fixtures: a clean database, hospitals with their inventory, staff,
// donors and session tokens. Each test builds the little data it needs.
import { randomUUID } from 'node:crypto';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import request from 'supertest';
import app from '../src/app.js';
import {
	BloodComponent,
	BloodGroup,
	type AccountStatus,
	type DonationStatus,
	type StaffRole,
	type VerificationStatus,
} from '../src/generated/prisma/enums.js';
import { prismaClient } from '../src/lib/prisma.js';

export const prisma = prismaClient;
export const api = () => request(app);

/** Password of every fixture account. */
export const PASSWORD = 'Test-password-123';
// A low bcrypt cost keeps fixtures fast; login compares hashes of any cost.
const passwordHash = bcrypt.hashSync(PASSWORD, 4);

/** Empty every table (except Prisma's migration history). */
export const resetDatabase = async () => {
	const tables = await prisma.$queryRaw<{ tablename: string }[]>`
		SELECT tablename FROM pg_tables
		WHERE schemaname = 'public' AND tablename <> '_prisma_migrations'`;
	if (tables.length === 0) return;
	const list = tables.map(({ tablename }) => `"public"."${tablename}"`).join(', ');
	await prisma.$executeRawUnsafe(`TRUNCATE TABLE ${list} RESTART IDENTITY CASCADE`);
};

/** A hospital with its inventory and all 32 stock rows at zero, like the seed. */
export const createHospital = async (name = 'Test Hospital') =>
	prisma.$transaction(async (tx) => {
		const inventory = await tx.hospitalInventory.create({ data: {} });
		const hospital = await tx.hospital.create({
			data: { name, city: 'Cairo', contactPhone: '+201000000000', inventoryId: inventory.id },
		});
		await tx.inventoryStock.createMany({
			data: Object.values(BloodGroup).flatMap((bloodGroup) =>
				Object.values(BloodComponent).map((component) => ({
					inventoryId: inventory.id,
					bloodGroup,
					component,
				})),
			),
		});
		return hospital;
	});

export const createStaff = async (
	hospitalId: string,
	role: StaffRole,
	options: { status?: AccountStatus; email?: string } = {},
) =>
	prisma.staffMember.create({
		data: {
			firstName: 'Test',
			lastName: role,
			email: options.email ?? `${role.toLowerCase()}-${randomUUID()}@test.local`,
			passwordHash,
			hospitalId,
			role,
			status: options.status ?? 'ACTIVE',
		},
	});

export const createDonor = async (
	options: {
		status?: AccountStatus;
		verificationStatus?: VerificationStatus;
		bloodGroup?: BloodGroup | null;
		email?: string;
		lastDonated?: Date | null;
	} = {},
) =>
	prisma.donor.create({
		data: {
			firstName: 'Test',
			lastName: 'Donor',
			email: options.email ?? `donor-${randomUUID()}@test.local`,
			passwordHash,
			contactPhone: '+201000000001',
			status: options.status ?? 'ACTIVE',
			verificationStatus: options.verificationStatus ?? 'VERIFIED',
			bloodGroup: options.bloodGroup === undefined ? 'O_NEGATIVE' : options.bloodGroup,
			lastDonated: options.lastDonated ?? null,
		},
	});

/** A bearer header for an account, signed like the real login endpoints do. */
export const authAs = (
	account: { id: string; email: string },
	type: 'staffMember' | 'donor',
) => {
	const token = jwt.sign(
		{ id: account.id, email: account.email, type },
		process.env.JWT_SECRET as string,
		{ expiresIn: '1 hour' },
	);
	return { Authorization: `Bearer ${token}` };
};

export const asStaff = (staff: { id: string; email: string }) => authAs(staff, 'staffMember');
export const asDonor = (donor: { id: string; email: string }) => authAs(donor, 'donor');

/** A hospital with one staff member of each role, plus their auth headers. */
export const createHospitalTeam = async (name?: string) => {
	const hospital = await createHospital(name);
	const admin = await createStaff(hospital.id, 'HOSPITAL_ADMIN');
	const verifier = await createStaff(hospital.id, 'MEDICAL_VERIFIER');
	const coordinator = await createStaff(hospital.id, 'COORDINATOR');
	return {
		hospital,
		admin,
		verifier,
		coordinator,
		as: {
			admin: asStaff(admin),
			verifier: asStaff(verifier),
			coordinator: asStaff(coordinator),
		},
	};
};

export const DAY_MS = 24 * 60 * 60 * 1000;
export const daysFromNow = (days: number) => new Date(Date.now() + days * DAY_MS);

/** A donation row inserted directly, to arrange a test in any status. */
export const createDonationRecord = async (
	hospitalId: string,
	donor: { id: string; bloodGroup: BloodGroup | null },
	options: {
		status?: DonationStatus;
		component?: BloodComponent;
		units?: number;
		expiresAt?: Date | null;
		requestId?: string | null;
	} = {},
) =>
	prisma.donation.create({
		data: {
			donorId: donor.id,
			hospitalId,
			requestId: options.requestId ?? null,
			bloodGroup: donor.bloodGroup ?? 'O_NEGATIVE',
			component: options.component ?? 'RED_CELLS',
			units: options.units ?? 1,
			status: options.status ?? 'SCHEDULED',
			expiresAt: options.expiresAt === undefined ? daysFromNow(30) : options.expiresAt,
		},
	});

/** A PENDING blood request inserted directly. */
export const createBloodRequestRecord = async (
	hospitalId: string,
	options: {
		bloodGroup?: BloodGroup;
		component?: BloodComponent;
		units?: number;
		status?: 'PENDING' | 'FULFILLED' | 'CANCELLED';
	} = {},
) =>
	prisma.bloodRequest.create({
		data: {
			patientName: 'Jane Patient',
			hospitalId,
			bloodGroup: options.bloodGroup ?? 'O_NEGATIVE',
			component: options.component ?? 'RED_CELLS',
			units: options.units ?? 1,
			status: options.status ?? 'PENDING',
		},
	});

/** Read one stock row of a hospital. */
export const getStock = async (
	hospitalId: string,
	bloodGroup: BloodGroup,
	component: BloodComponent,
) => {
	const hospital = await prisma.hospital.findUniqueOrThrow({ where: { id: hospitalId } });
	return prisma.inventoryStock.findUniqueOrThrow({
		where: {
			inventoryId_bloodGroup_component: {
				inventoryId: hospital.inventoryId,
				bloodGroup,
				component,
			},
		},
	});
};

/** Set one stock row directly, to arrange a test. */
export const setStock = async (
	hospitalId: string,
	bloodGroup: BloodGroup,
	component: BloodComponent,
	availableUnits: number,
	reservedUnits = 0,
) => {
	const stock = await getStock(hospitalId, bloodGroup, component);
	return prisma.inventoryStock.update({
		where: { id: stock.id },
		data: { availableUnits, reservedUnits },
	});
};
