// Runs once before all test files: checks the target database and applies the
// migrations to it.
import { execFileSync } from 'node:child_process';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { assertTestDatabase, TEST_DATABASE_URL } from './test-env.js';

const apiRoot = fileURLToPath(new URL('..', import.meta.url));

export default function setup() {
	assertTestDatabase(TEST_DATABASE_URL);

	// Resolve the Prisma CLI from this package, wherever pnpm placed it
	// (apps/api/node_modules or the hoisted root node_modules).
	const prismaCli = createRequire(import.meta.url).resolve('prisma/build/index.js');
	try {
		execFileSync(
			process.execPath,
			[prismaCli, 'migrate', 'deploy', '--config', 'prisma7.config.ts'],
			{
				cwd: apiRoot,
				env: { ...process.env, DATABASE_URL: TEST_DATABASE_URL },
				stdio: 'pipe',
			},
		);
	} catch (err) {
		const output = (err as { stderr?: Buffer; stdout?: Buffer }).stderr?.toString()
			|| (err as { stdout?: Buffer }).stdout?.toString()
			|| String(err);
		throw new Error(
			`Could not migrate the test database. Is it running? Start it with `
				+ `\`pnpm test:db:up\` from the repo root.\n\n${output}`,
		);
	}
}
