import { execFileSync } from 'node:child_process';

// Empty and re-seed the postgres-test database before the browser tests.
// The API package owns the database logic (and refuses any other database).
export default function globalSetup() {
	try {
		execFileSync('pnpm', ['--filter', 'bloodconnect-api', 'test:e2e:db'], {
			stdio: 'pipe',
			env: process.env,
		});
	} catch (err) {
		const output = (err as { stderr?: Buffer; stdout?: Buffer });
		throw new Error(
			'Could not prepare the test database. Is it running? Start it with '
				+ '`pnpm test:db:up` from the repo root.\n\n'
				+ (output.stderr?.toString() || output.stdout?.toString() || String(err)),
		);
	}
}
