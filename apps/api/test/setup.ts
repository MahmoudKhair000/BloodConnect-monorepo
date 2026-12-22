// Runs in each test file before its tests: a clean database for every test,
// and the Prisma connection closed at the end.
import { afterAll, beforeEach } from 'vitest';
import { assertTestDatabase } from './test-env.js';
import { prisma, resetDatabase } from './helpers.js';

assertTestDatabase(process.env.DATABASE_URL);

beforeEach(async () => {
	await resetDatabase();
});

afterAll(async () => {
	await prisma.$disconnect();
});
