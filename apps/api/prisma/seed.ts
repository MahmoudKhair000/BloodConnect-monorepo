import 'dotenv/config';

import bcrypt from 'bcryptjs';
import { PrismaPg } from '@prisma/adapter-pg';
import { PrismaClient } from '../src/generated/prisma/client.js';

const connectionString = process.env.DATABASE_URL;

if (!connectionString) {
	throw new Error('DATABASE_URL is not defined');
}

const prisma = new PrismaClient({
	adapter: new PrismaPg({ connectionString }),
});

const password = process.env.SEED_PASSWORD || 'Password123!';
const passwordHash = await bcrypt.hash(password, 12);

const hospitalId = '10000000-0000-4000-8000-000000000001';
const adminId = '20000000-0000-4000-8000-000000000001';
const coordinatorId = '20000000-0000-4000-8000-000000000002';
const verifierId = '20000000-0000-4000-8000-000000000003';
const createSeedId = (prefix: string, number: number) =>
	`${prefix}${number.toString().padStart(12, '0')}`;
const donorId = (number: number) =>
	createSeedId('30000000-0000-4000-8000-', number);
const requestId = (number: number) =>
	createSeedId('40000000-0000-4000-8000-', number);
const donationId = (number: number) =>
	createSeedId('50000000-0000-4000-8000-', number);
const donorOneId = donorId(1);
const donorTwoId = donorId(2);
const donorThreeId = donorId(3);
const donorFourId = donorId(4);
const requestOneId = requestId(1);
const requestTwoId = requestId(2);
const requestThreeId = requestId(3);
const requestFourId = requestId(4);

try {
	const hospital = await prisma.hospital.upsert({
		where: { id: hospitalId },
		update: {},
		create: {
			id: hospitalId,
			name: 'Central Blood Center',
			city: 'Amman',
			contactPhone: '+962-6-555-0100',
			inventory: { create: {} },
		},
	});

	const inventory = await prisma.hospitalInventory.findUniqueOrThrow({
		where: { id: hospital.inventoryId },
	});
	await prisma.inventoryStock.createMany({
		data: [
			'A_POSITIVE',
			'A_NEGATIVE',
			'B_POSITIVE',
			'B_NEGATIVE',
			'AB_POSITIVE',
			'AB_NEGATIVE',
			'O_POSITIVE',
			'O_NEGATIVE',
		].flatMap((bloodGroup) =>
			['WHOLE_BLOOD', 'RED_CELLS', 'PLATELETS', 'PLASMA'].map((component) => ({
				inventoryId: inventory.id,
				bloodGroup: bloodGroup as
					| 'A_POSITIVE'
					| 'A_NEGATIVE'
					| 'B_POSITIVE'
					| 'B_NEGATIVE'
					| 'AB_POSITIVE'
					| 'AB_NEGATIVE'
					| 'O_POSITIVE'
					| 'O_NEGATIVE',
				component: component as
					| 'WHOLE_BLOOD'
					| 'RED_CELLS'
					| 'PLATELETS'
					| 'PLASMA',
			})),
		),
		skipDuplicates: true,
	});
	await prisma.inventoryStock.updateMany({
		where: {
			inventoryId: inventory.id,
			bloodGroup: 'O_POSITIVE',
			component: 'RED_CELLS',
		},
		data: { availableUnits: 1 },
	});

	await prisma.staffMember.upsert({
		where: { email: 'admin@bloodconnect.local' },
		update: {},
		create: {
			id: adminId,
			firstName: 'Hospital',
			lastName: 'Admin',
			email: 'admin@bloodconnect.local',
			passwordHash,
			hospitalId,
			role: 'HOSPITAL_ADMIN',
			status: 'ACTIVE',
		},
	});

	await prisma.staffMember.upsert({
		where: { email: 'coordinator@bloodconnect.local' },
		update: {},
		create: {
			id: coordinatorId,
			firstName: 'Request',
			lastName: 'Coordinator',
			email: 'coordinator@bloodconnect.local',
			passwordHash,
			hospitalId,
			role: 'COORDINATOR',
			status: 'ACTIVE',
		},
	});

	await prisma.staffMember.upsert({
		where: { email: 'verifier@bloodconnect.local' },
		update: {},
		create: {
			id: verifierId,
			firstName: 'Medical',
			lastName: 'Verifier',
			email: 'verifier@bloodconnect.local',
			passwordHash,
			hospitalId,
			role: 'MEDICAL_VERIFIER',
			status: 'ACTIVE',
		},
	});

	const donorSeeds = [
		{
			id: donorOneId,
			firstName: 'Lina',
			lastName: 'Ahmad',
			email: 'donor.one@bloodconnect.local',
			contactPhone: '+962-79-555-0101',
			status: 'ACTIVE',
			verificationStatus: 'VERIFIED',
			bloodGroup: 'O_POSITIVE',
			lastDonated: new Date('2026-11-29T10:00:00.000Z'),
		},
		{
			id: donorTwoId,
			firstName: 'Omar',
			lastName: 'Hassan',
			email: 'donor.two@bloodconnect.local',
			contactPhone: '+962-79-555-0102',
			status: 'ACTIVE',
			verificationStatus: 'PENDING',
			bloodGroup: 'A_NEGATIVE',
		},
		{
			id: donorThreeId,
			firstName: 'Maya',
			lastName: 'Khalil',
			email: 'donor.three@bloodconnect.local',
			contactPhone: '+962-79-555-0103',
			status: 'ACTIVE',
			verificationStatus: 'VERIFIED',
			bloodGroup: 'B_POSITIVE',
		},
		{
			id: donorFourId,
			firstName: 'Yousef',
			lastName: 'Nasser',
			email: 'donor.four@bloodconnect.local',
			contactPhone: '+962-79-555-0104',
			status: 'ACTIVE',
			verificationStatus: 'VERIFIED',
			bloodGroup: 'AB_NEGATIVE',
		},
		{
			id: donorId(5),
			firstName: 'Rami',
			lastName: 'Odeh',
			email: 'donor.five@bloodconnect.local',
			contactPhone: '+962-79-555-0105',
			status: 'ACTIVE',
			verificationStatus: 'VERIFIED',
			bloodGroup: 'O_NEGATIVE',
		},
		{
			id: donorId(6),
			firstName: 'Salma',
			lastName: 'Nasser',
			email: 'donor.six@bloodconnect.local',
			contactPhone: '+962-79-555-0106',
			status: 'ACTIVE',
			verificationStatus: 'VERIFIED',
			bloodGroup: 'O_POSITIVE',
			lastDonated: new Date('2026-12-01T10:00:00.000Z'),
		},
		{
			id: donorId(7),
			firstName: 'Adam',
			lastName: 'Zaid',
			email: 'donor.seven@bloodconnect.local',
			contactPhone: '+962-79-555-0107',
			status: 'ACTIVE',
			verificationStatus: 'VERIFIED',
			bloodGroup: 'A_POSITIVE',
		},
		{
			id: donorId(8),
			firstName: 'Noor',
			lastName: 'Saleh',
			email: 'donor.eight@bloodconnect.local',
			contactPhone: '+962-79-555-0108',
			status: 'ACTIVE',
			verificationStatus: 'VERIFIED',
			bloodGroup: 'A_NEGATIVE',
			lastDonated: new Date('2026-12-04T10:00:00.000Z'),
		},
		{
			id: donorId(9),
			firstName: 'Sami',
			lastName: 'Taha',
			email: 'donor.nine@bloodconnect.local',
			contactPhone: '+962-79-555-0109',
			status: 'ACTIVE',
			verificationStatus: 'VERIFIED',
			bloodGroup: 'B_NEGATIVE',
			lastDonated: new Date('2026-12-03T10:00:00.000Z'),
		},
		{
			id: donorId(10),
			firstName: 'Hala',
			lastName: 'Faris',
			email: 'donor.ten@bloodconnect.local',
			contactPhone: '+962-79-555-0110',
			status: 'ACTIVE',
			verificationStatus: 'VERIFIED',
			bloodGroup: 'B_POSITIVE',
			lastDonated: new Date('2026-12-05T10:00:00.000Z'),
		},
		{
			id: donorId(11),
			firstName: 'Karim',
			lastName: 'Haddad',
			email: 'donor.eleven@bloodconnect.local',
			contactPhone: '+962-79-555-0111',
			status: 'ACTIVE',
			verificationStatus: 'VERIFIED',
			bloodGroup: 'AB_POSITIVE',
		},
		{
			id: donorId(12),
			firstName: 'Dalia',
			lastName: 'Hamdan',
			email: 'donor.twelve@bloodconnect.local',
			contactPhone: '+962-79-555-0112',
			status: 'ACTIVE',
			verificationStatus: 'VERIFIED',
			bloodGroup: 'AB_NEGATIVE',
			lastDonated: new Date('2026-12-01T10:00:00.000Z'),
		},
		{
			id: donorId(13),
			firstName: 'Fadi',
			lastName: 'Qasem',
			email: 'donor.thirteen@bloodconnect.local',
			contactPhone: '+962-79-555-0113',
			status: 'ACTIVE',
			verificationStatus: 'PENDING',
			bloodGroup: 'O_POSITIVE',
		},
		{
			id: donorId(14),
			firstName: 'Reem',
			lastName: 'Shami',
			email: 'donor.fourteen@bloodconnect.local',
			contactPhone: '+962-79-555-0114',
			status: 'ACTIVE',
			verificationStatus: 'PENDING',
			bloodGroup: 'A_POSITIVE',
		},
		{
			id: donorId(15),
			firstName: 'Basel',
			lastName: 'Houri',
			email: 'donor.fifteen@bloodconnect.local',
			contactPhone: '+962-79-555-0115',
			status: 'ACTIVE',
			verificationStatus: 'REJECTED',
			bloodGroup: 'B_NEGATIVE',
		},
		{
			id: donorId(16),
			firstName: 'Yara',
			lastName: 'Khalaf',
			email: 'donor.sixteen@bloodconnect.local',
			contactPhone: '+962-79-555-0116',
			status: 'INACTIVE',
			verificationStatus: 'VERIFIED',
			bloodGroup: 'AB_POSITIVE',
		},
		{
			id: donorId(17),
			firstName: 'Tareq',
			lastName: 'Darwish',
			email: 'donor.seventeen@bloodconnect.local',
			contactPhone: '+962-79-555-0117',
			status: 'ACTIVE',
			verificationStatus: 'VERIFIED',
			bloodGroup: 'O_NEGATIVE',
			lastDonated: new Date('2026-12-02T10:00:00.000Z'),
		},
		{
			id: donorId(18),
			firstName: 'Rawan',
			lastName: 'Masri',
			email: 'donor.eighteen@bloodconnect.local',
			contactPhone: '+962-79-555-0118',
			status: 'ACTIVE',
			verificationStatus: 'PENDING',
			bloodGroup: 'A_NEGATIVE',
		},
		{
			id: donorId(19),
			firstName: 'Zain',
			lastName: 'Ibrahim',
			email: 'donor.nineteen@bloodconnect.local',
			contactPhone: '+962-79-555-0119',
			status: 'ACTIVE',
			verificationStatus: 'VERIFIED',
			bloodGroup: 'B_POSITIVE',
			lastDonated: new Date('2026-10-11T10:00:00.000Z'),
		},
		{
			id: donorId(20),
			firstName: 'Tala',
			lastName: 'Khoury',
			email: 'donor.twenty@bloodconnect.local',
			contactPhone: '+962-79-555-0120',
			status: 'ACTIVE',
			verificationStatus: 'REJECTED',
			bloodGroup: 'AB_NEGATIVE',
		},
		{
			id: donorId(21),
			firstName: 'Mira',
			lastName: 'Awad',
			email: 'donor.twenty-one@bloodconnect.local',
			contactPhone: '+962-79-555-0121',
			status: 'ACTIVE',
			verificationStatus: 'VERIFIED',
			bloodGroup: 'B_NEGATIVE',
		},
	] as const;

	for (const donor of donorSeeds) {
		await prisma.donor.upsert({
			where: { email: donor.email },
			update: {},
			create: { ...donor, passwordHash },
		});
	}

	await prisma.bloodRequest.upsert({
		where: { id: requestOneId },
		update: {
			component: 'RED_CELLS',
		},
		create: {
			id: requestOneId,
			patientName: 'Sample Patient One',
			bloodGroup: 'O_POSITIVE',
			component: 'RED_CELLS',
			units: 2,
			hospitalId,
			createdAt: new Date('2026-11-28T08:00:00.000Z'),
			pendingAt: new Date('2026-11-28T08:00:00.000Z'),
			requiredBy: new Date('2027-01-15T12:00:00.000Z'),
			status: 'PENDING',
		},
	});

	await prisma.bloodRequest.upsert({
		where: { id: requestTwoId },
		update: { component: 'WHOLE_BLOOD' },
		create: {
			id: requestTwoId,
			patientName: 'Sample Patient Two',
			bloodGroup: 'A_NEGATIVE',
			component: 'WHOLE_BLOOD',
			units: 1,
			hospitalId,
			createdAt: new Date('2026-11-29T08:00:00.000Z'),
			pendingAt: new Date('2026-11-29T08:00:00.000Z'),
			requiredBy: new Date('2027-02-01T12:00:00.000Z'),
			status: 'PENDING',
		},
	});

	await prisma.bloodRequest.upsert({
		where: { id: requestThreeId },
		update: { component: 'WHOLE_BLOOD' },
		create: {
			id: requestThreeId,
			patientName: 'Sample Patient Three',
			bloodGroup: 'B_POSITIVE',
			component: 'WHOLE_BLOOD',
			units: 1,
			hospitalId,
			createdAt: new Date('2026-12-01T08:00:00.000Z'),
			pendingAt: new Date('2026-12-01T08:00:00.000Z'),
			requiredBy: new Date('2027-01-15T12:00:00.000Z'),
			status: 'PENDING',
		},
	});

	await prisma.bloodRequest.upsert({
		where: { id: requestFourId },
		update: { component: 'WHOLE_BLOOD' },
		create: {
			id: requestFourId,
			patientName: 'Sample Patient Four',
			bloodGroup: 'AB_NEGATIVE',
			component: 'WHOLE_BLOOD',
			units: 2,
			hospitalId,
			createdAt: new Date('2026-12-02T08:00:00.000Z'),
			pendingAt: new Date('2026-12-02T08:00:00.000Z'),
			requiredBy: new Date('2027-02-01T12:00:00.000Z'),
			status: 'PENDING',
		},
	});

	const requestSeeds = [
		{
			id: requestId(5),
			patientName: 'Sample Patient Five',
			bloodGroup: 'O_NEGATIVE',
			component: 'PLASMA',
			units: 1,
			status: 'PENDING',
			createdAt: new Date('2026-12-03T08:00:00.000Z'),
			pendingAt: new Date('2026-12-03T08:00:00.000Z'),
			requiredBy: new Date('2027-01-10T12:00:00.000Z'),
		},
		{
			id: requestId(6),
			patientName: 'Sample Patient Six',
			bloodGroup: 'A_POSITIVE',
			component: 'RED_CELLS',
			units: 2,
			status: 'PENDING',
			createdAt: new Date('2026-12-03T09:00:00.000Z'),
			pendingAt: new Date('2026-12-03T09:00:00.000Z'),
			requiredBy: new Date('2027-01-12T12:00:00.000Z'),
		},
		{
			id: requestId(7),
			patientName: 'Sample Patient Seven',
			bloodGroup: 'B_NEGATIVE',
			component: 'PLATELETS',
			units: 1,
			status: 'PENDING',
			createdAt: new Date('2026-12-03T10:00:00.000Z'),
			pendingAt: new Date('2026-12-03T10:00:00.000Z'),
			requiredBy: new Date('2027-01-14T12:00:00.000Z'),
		},
		{
			id: requestId(8),
			patientName: 'Sample Patient Eight',
			bloodGroup: 'AB_POSITIVE',
			component: 'WHOLE_BLOOD',
			units: 2,
			status: 'PENDING',
			createdAt: new Date('2026-12-03T11:00:00.000Z'),
			pendingAt: new Date('2026-12-03T11:00:00.000Z'),
			requiredBy: new Date('2027-01-16T12:00:00.000Z'),
		},
		{
			id: requestId(9),
			patientName: 'Sample Patient Nine',
			bloodGroup: 'O_POSITIVE',
			component: 'PLATELETS',
			units: 2,
			status: 'FULFILLED',
			createdAt: new Date('2026-11-29T08:00:00.000Z'),
			pendingAt: new Date('2026-11-29T08:00:00.000Z'),
			requiredBy: new Date('2026-12-10T12:00:00.000Z'),
			fulfilledAt: new Date('2026-12-02T12:00:00.000Z'),
		},
		{
			id: requestId(10),
			patientName: 'Sample Patient Ten',
			bloodGroup: 'A_NEGATIVE',
			component: 'PLASMA',
			units: 1,
			status: 'PENDING',
			createdAt: new Date('2026-12-04T08:00:00.000Z'),
			pendingAt: new Date('2026-12-04T08:00:00.000Z'),
			requiredBy: new Date('2027-01-18T12:00:00.000Z'),
		},
		{
			id: requestId(11),
			patientName: 'Sample Patient Eleven',
			bloodGroup: 'B_POSITIVE',
			component: 'RED_CELLS',
			units: 3,
			status: 'PENDING',
			createdAt: new Date('2026-12-04T09:00:00.000Z'),
			pendingAt: new Date('2026-12-04T09:00:00.000Z'),
			requiredBy: new Date('2027-01-20T12:00:00.000Z'),
		},
		{
			id: requestId(12),
			patientName: 'Sample Patient Twelve',
			bloodGroup: 'AB_NEGATIVE',
			component: 'RED_CELLS',
			units: 2,
			status: 'PENDING',
			createdAt: new Date('2026-12-04T10:00:00.000Z'),
			pendingAt: new Date('2026-12-04T10:00:00.000Z'),
			requiredBy: new Date('2027-01-22T12:00:00.000Z'),
		},
		{
			id: requestId(13),
			patientName: 'Sample Patient Thirteen',
			bloodGroup: 'O_NEGATIVE',
			component: 'WHOLE_BLOOD',
			units: 1,
			status: 'CANCELLED',
			createdAt: new Date('2026-11-30T08:00:00.000Z'),
			pendingAt: new Date('2026-11-30T08:00:00.000Z'),
			requiredBy: new Date('2026-12-12T12:00:00.000Z'),
			cancelledAt: new Date('2026-12-01T12:00:00.000Z'),
		},
		{
			id: requestId(14),
			patientName: 'Sample Patient Fourteen',
			bloodGroup: 'A_POSITIVE',
			component: 'WHOLE_BLOOD',
			units: 1,
			status: 'CANCELLED',
			createdAt: new Date('2026-12-01T08:00:00.000Z'),
			pendingAt: new Date('2026-12-01T08:00:00.000Z'),
			requiredBy: new Date('2026-12-15T12:00:00.000Z'),
			cancelledAt: new Date('2026-12-02T12:00:00.000Z'),
		},
		{
			id: requestId(15),
			patientName: 'Sample Patient Fifteen',
			bloodGroup: 'B_NEGATIVE',
			component: 'PLASMA',
			units: 1,
			status: 'FULFILLED',
			createdAt: new Date('2026-12-01T09:00:00.000Z'),
			pendingAt: new Date('2026-12-01T09:00:00.000Z'),
			requiredBy: new Date('2026-12-20T12:00:00.000Z'),
			fulfilledAt: new Date('2026-12-04T12:00:00.000Z'),
		},
		{
			id: requestId(16),
			patientName: 'Sample Patient Sixteen',
			bloodGroup: 'AB_POSITIVE',
			component: 'PLASMA',
			units: 2,
			status: 'PENDING',
			createdAt: new Date('2026-12-05T08:00:00.000Z'),
			pendingAt: new Date('2026-12-05T08:00:00.000Z'),
			requiredBy: new Date('2027-01-25T12:00:00.000Z'),
		},
	] as const;

	for (const request of requestSeeds) {
		const { id, ...requestData } = request;
		await prisma.bloodRequest.upsert({
			where: { id },
			update: requestData,
			create: {
				id,
				...requestData,
				hospitalId,
			},
		});
	}

	await prisma.donation.upsert({
		where: { id: donationId(1) },
		update: {},
		create: {
			id: donationId(1),
			donorId: donorOneId,
			hospitalId,
			requestId: requestOneId,
			bloodGroup: 'O_POSITIVE',
			component: 'RED_CELLS',
			units: 1,
			status: 'VERIFIED',
			createdAt: new Date('2026-11-28T10:00:00.000Z'),
			scheduledAt: new Date('2026-11-28T10:00:00.000Z'),
			donatedAt: new Date('2026-11-29T10:00:00.000Z'),
			collectedAt: new Date('2026-11-29T10:00:00.000Z'),
			verifiedAt: new Date('2026-11-29T11:00:00.000Z'),
			expiresAt: new Date('2027-03-29T10:00:00.000Z'),
		},
	});

	await prisma.donation.upsert({
		where: { id: donationId(2) },
		update: {},
		create: {
			id: donationId(2),
			donorId: donorThreeId,
			hospitalId,
			requestId: requestThreeId,
			bloodGroup: 'B_POSITIVE',
			component: 'WHOLE_BLOOD',
			units: 1,
			status: 'SCHEDULED',
			scheduledAt: new Date(),
		},
	});

	await prisma.donation.upsert({
		where: { id: donationId(3) },
		update: {},
		create: {
			id: donationId(3),
			donorId: donorFourId,
			hospitalId,
			requestId: requestFourId,
			bloodGroup: 'AB_NEGATIVE',
			component: 'WHOLE_BLOOD',
			units: 1,
			status: 'SCHEDULED',
			scheduledAt: new Date(),
		},
	});

	const donationSeeds = [
		{
			id: donationId(4),
			donorId: donorId(6),
			requestId: requestOneId,
			bloodGroup: 'O_POSITIVE',
			component: 'RED_CELLS',
			units: 1,
			status: 'SCHEDULED',
			createdAt: new Date('2026-11-29T10:00:00.000Z'),
			scheduledAt: new Date('2026-12-10T10:00:00.000Z'),
		},
		{
			id: donationId(5),
			donorId: donorId(7),
			requestId: requestId(6),
			bloodGroup: 'A_POSITIVE',
			component: 'RED_CELLS',
			units: 2,
			status: 'SCHEDULED',
			createdAt: new Date('2026-12-03T10:00:00.000Z'),
			scheduledAt: new Date('2026-12-12T10:00:00.000Z'),
		},
		{
			id: donationId(6),
			donorId: donorId(5),
			requestId: requestId(5),
			bloodGroup: 'O_NEGATIVE',
			component: 'PLASMA',
			units: 1,
			status: 'SCHEDULED',
			createdAt: new Date('2026-12-03T11:00:00.000Z'),
			scheduledAt: new Date('2026-12-09T10:00:00.000Z'),
		},
		{
			id: donationId(7),
			donorId: donorId(10),
			requestId: requestId(11),
			bloodGroup: 'B_POSITIVE',
			component: 'RED_CELLS',
			units: 1,
			status: 'SCHEDULED',
			createdAt: new Date('2026-12-04T10:00:00.000Z'),
			scheduledAt: new Date('2026-12-11T10:00:00.000Z'),
		},
		{
			id: donationId(8),
			donorId: donorId(8),
			requestId: requestId(10),
			bloodGroup: 'A_NEGATIVE',
			component: 'PLASMA',
			units: 1,
			status: 'COLLECTED',
			createdAt: new Date('2026-12-02T10:00:00.000Z'),
			scheduledAt: new Date('2026-12-03T10:00:00.000Z'),
			donatedAt: new Date('2026-12-04T10:00:00.000Z'),
			collectedAt: new Date('2026-12-04T10:00:00.000Z'),
			expiresAt: new Date('2027-01-04T10:00:00.000Z'),
		},
		{
			id: donationId(9),
			donorId: donorId(6),
			requestId: requestId(9),
			bloodGroup: 'O_POSITIVE',
			component: 'PLATELETS',
			units: 2,
			status: 'VERIFIED',
			createdAt: new Date('2026-11-30T10:00:00.000Z'),
			scheduledAt: new Date('2026-11-30T10:00:00.000Z'),
			donatedAt: new Date('2026-12-01T10:00:00.000Z'),
			collectedAt: new Date('2026-12-01T10:00:00.000Z'),
			verifiedAt: new Date('2026-12-01T11:00:00.000Z'),
			expiresAt: new Date('2027-03-01T10:00:00.000Z'),
		},
		{
			id: donationId(10),
			donorId: donorId(17),
			requestId: requestId(5),
			bloodGroup: 'O_NEGATIVE',
			component: 'PLASMA',
			units: 1,
			status: 'VERIFIED',
			createdAt: new Date('2026-12-01T10:00:00.000Z'),
			scheduledAt: new Date('2026-12-01T10:00:00.000Z'),
			donatedAt: new Date('2026-12-02T10:00:00.000Z'),
			collectedAt: new Date('2026-12-02T10:00:00.000Z'),
			verifiedAt: new Date('2026-12-02T11:00:00.000Z'),
			expiresAt: new Date('2027-03-02T10:00:00.000Z'),
		},
		{
			id: donationId(11),
			donorId: donorId(12),
			requestId: requestId(12),
			bloodGroup: 'AB_NEGATIVE',
			component: 'RED_CELLS',
			units: 2,
			status: 'VERIFIED',
			createdAt: new Date('2026-11-30T12:00:00.000Z'),
			scheduledAt: new Date('2026-11-30T12:00:00.000Z'),
			donatedAt: new Date('2026-12-01T12:00:00.000Z'),
			collectedAt: new Date('2026-12-01T12:00:00.000Z'),
			verifiedAt: new Date('2026-12-01T13:00:00.000Z'),
			expiresAt: new Date('2027-03-01T12:00:00.000Z'),
		},
		{
			id: donationId(12),
			donorId: donorThreeId,
			bloodGroup: 'B_POSITIVE',
			component: 'WHOLE_BLOOD',
			units: 1,
			status: 'REJECTED',
			createdAt: new Date('2026-12-01T10:00:00.000Z'),
			scheduledAt: new Date('2026-12-02T10:00:00.000Z'),
			rejectedAt: new Date('2026-12-03T10:00:00.000Z'),
		},
		{
			id: donationId(13),
			donorId: donorId(19),
			bloodGroup: 'B_POSITIVE',
			component: 'RED_CELLS',
			units: 1,
			status: 'EXPIRED',
			createdAt: new Date('2026-10-10T10:00:00.000Z'),
			scheduledAt: new Date('2026-10-10T10:00:00.000Z'),
			donatedAt: new Date('2026-10-11T10:00:00.000Z'),
			collectedAt: new Date('2026-10-11T10:00:00.000Z'),
			expiresAt: new Date('2026-11-10T10:00:00.000Z'),
			expiredAt: new Date('2026-11-10T10:00:00.000Z'),
		},
		{
			id: donationId(14),
			donorId: donorId(11),
			requestId: requestId(8),
			bloodGroup: 'AB_POSITIVE',
			component: 'WHOLE_BLOOD',
			units: 1,
			status: 'SCHEDULED',
			createdAt: new Date('2026-12-04T10:00:00.000Z'),
			scheduledAt: new Date('2026-12-09T10:00:00.000Z'),
		},
		{
			id: donationId(15),
			donorId: donorId(10),
			requestId: requestId(11),
			bloodGroup: 'B_POSITIVE',
			component: 'RED_CELLS',
			units: 1,
			status: 'COLLECTED',
			createdAt: new Date('2026-12-04T11:00:00.000Z'),
			scheduledAt: new Date('2026-12-04T11:00:00.000Z'),
			donatedAt: new Date('2026-12-05T10:00:00.000Z'),
			collectedAt: new Date('2026-12-05T10:00:00.000Z'),
			expiresAt: new Date('2027-01-05T10:00:00.000Z'),
		},
		{
			id: donationId(16),
			donorId: donorOneId,
			bloodGroup: 'O_POSITIVE',
			component: 'WHOLE_BLOOD',
			units: 1,
			status: 'SCHEDULED',
			createdAt: new Date('2026-12-05T10:00:00.000Z'),
			scheduledAt: new Date('2026-12-11T10:00:00.000Z'),
		},
		{
			id: donationId(17),
			donorId: donorId(9),
			requestId: requestId(15),
			bloodGroup: 'B_NEGATIVE',
			component: 'PLASMA',
			units: 1,
			status: 'VERIFIED',
			createdAt: new Date('2026-12-02T10:00:00.000Z'),
			scheduledAt: new Date('2026-12-02T10:00:00.000Z'),
			donatedAt: new Date('2026-12-03T10:00:00.000Z'),
			collectedAt: new Date('2026-12-03T10:00:00.000Z'),
			verifiedAt: new Date('2026-12-03T11:00:00.000Z'),
			expiresAt: new Date('2027-03-03T10:00:00.000Z'),
		},
		{
			id: donationId(18),
			donorId: donorFourId,
			requestId: requestId(12),
			bloodGroup: 'AB_NEGATIVE',
			component: 'RED_CELLS',
			units: 1,
			status: 'REJECTED',
			createdAt: new Date('2026-12-02T10:00:00.000Z'),
			scheduledAt: new Date('2026-12-02T10:00:00.000Z'),
			rejectedAt: new Date('2026-12-03T10:00:00.000Z'),
		},
		{
			id: donationId(19),
			donorId: donorOneId,
			bloodGroup: 'O_POSITIVE',
			component: 'RED_CELLS',
			units: 1,
			status: 'EXPIRED',
			createdAt: new Date('2026-10-01T10:00:00.000Z'),
			scheduledAt: new Date('2026-10-01T10:00:00.000Z'),
			donatedAt: new Date('2026-10-02T10:00:00.000Z'),
			collectedAt: new Date('2026-10-02T10:00:00.000Z'),
			expiresAt: new Date('2026-11-01T10:00:00.000Z'),
			expiredAt: new Date('2026-11-01T10:00:00.000Z'),
		},
	] as const;

	for (const donation of donationSeeds) {
		await prisma.donation.upsert({
			where: { id: donation.id },
			update: {},
			create: { ...donation, hospitalId },
		});
	}

	console.log('Database seeded successfully.');
	console.log(`Seed account password: ${password}`);
	console.log('Seed staff accounts:');
	console.log('  admin@bloodconnect.local');
	console.log('  coordinator@bloodconnect.local');
	console.log('  verifier@bloodconnect.local');
	console.log(`Seeded ${donorSeeds.length} donor accounts.`);
} catch (error) {
	console.error('Database seeding failed:', error);
	process.exitCode = 1;
} finally {
	await prisma.$disconnect();
}
