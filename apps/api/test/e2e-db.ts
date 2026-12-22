// Prepares the test database for the client's Playwright tests: migrate, empty
// every table, then load the normal seed (prisma/seed.ts), so the browser
// tests start from the same known data every run.
//
// Run with `pnpm --filter bloodconnect-api test:e2e:db` (Playwright's global
// setup does this). Same guard as the API tests: only the postgres-test
// database on port 5435.
import { execFileSync } from 'node:child_process';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import migrate from './global-setup.js';
import { assertTestDatabase, TEST_DATABASE_URL } from './test-env.js';

assertTestDatabase(TEST_DATABASE_URL);
process.env.DATABASE_URL = TEST_DATABASE_URL;

migrate();

// Imported after DATABASE_URL is set, so the client connects to the test database.
const { prisma, resetDatabase } = await import('./helpers.js');
await resetDatabase();
await prisma.$disconnect();

const apiRoot = fileURLToPath(new URL('..', import.meta.url));
const tsxCli = createRequire(import.meta.url).resolve('tsx/cli');
execFileSync(process.execPath, [tsxCli, 'prisma/seed.ts'], {
	cwd: apiRoot,
	env: { ...process.env, DATABASE_URL: TEST_DATABASE_URL, SEED_PASSWORD: '' },
	stdio: 'inherit',
});
