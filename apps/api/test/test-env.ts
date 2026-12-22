// Settings shared by the Vitest config, the global setup and the test files.
// The database is the throwaway `postgres-test` Compose service (port 5435,
// in-memory storage); start it with `pnpm test:db:up` from the repo root.

export const TEST_DATABASE_PORT = '5435';
export const TEST_DATABASE_NAME = 'bloodconnect_test';

export const TEST_DATABASE_URL =
	process.env.TEST_DATABASE_URL
	?? `postgresql://bloodconnect_test:bloodconnect_test@localhost:${TEST_DATABASE_PORT}/${TEST_DATABASE_NAME}`;

export const TEST_JWT_SECRET = 'test-only-jwt-secret-that-is-long-enough-0123456789';

/**
 * Refuse to run against anything that isn't the test database. The tests
 * truncate every table, so pointing them at the dev database by mistake would
 * wipe it.
 */
export const assertTestDatabase = (url: string | undefined) => {
	let parsed: URL;
	try {
		parsed = new URL(url ?? '');
	} catch {
		throw new Error(`Tests need a valid DATABASE_URL, got "${url ?? ''}"`);
	}
	if (
		parsed.port !== TEST_DATABASE_PORT
		|| parsed.pathname.replace(/^\//, '') !== TEST_DATABASE_NAME
	) {
		throw new Error(
			`Refusing to run tests against ${parsed.host}${parsed.pathname}: `
				+ `the tests wipe the database, so they only run against `
				+ `port ${TEST_DATABASE_PORT}, database "${TEST_DATABASE_NAME}" `
				+ `(the postgres-test Compose service).`,
		);
	}
};
