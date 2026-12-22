// S10: the server refuses to start without a usable configuration.
import { execFile } from 'node:child_process';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { promisify } from 'node:util';
import { describe, expect, it } from 'vitest';
import { assertValidEnv, jwtSecretProblem, MIN_JWT_SECRET_LENGTH } from '../src/config/env.js';

const LONG_SECRET = 'x'.repeat(MIN_JWT_SECRET_LENGTH);

describe('JWT secret check', () => {
	it('accepts a secret of at least 32 characters', () => {
		expect(jwtSecretProblem(LONG_SECRET)).toBeNull();
	});

	it('refuses a missing, empty or short secret', () => {
		expect(jwtSecretProblem(undefined)).toMatch(/not set/);
		expect(jwtSecretProblem('')).toMatch(/not set/);
		expect(jwtSecretProblem('x'.repeat(MIN_JWT_SECRET_LENGTH - 1))).toMatch(/at least 32/);
	});

	it('reports every problem at once', () => {
		expect(() => assertValidEnv({})).toThrow(/DATABASE_URL is not set[\s\S]*JWT_SECRET is not set/);
		expect(() => assertValidEnv({ DATABASE_URL: 'postgresql://x', JWT_SECRET: LONG_SECRET })).not.toThrow();
	});
});

describe('server startup', () => {
	it('exits with a clear message when JWT_SECRET is too short', async () => {
		const apiRoot = fileURLToPath(new URL('..', import.meta.url));
		const tsxCli = createRequire(import.meta.url).resolve('tsx/cli');
		const run = promisify(execFile)(process.execPath, [tsxCli, 'src/server.ts'], {
			cwd: apiRoot,
			env: { ...process.env, JWT_SECRET: 'too-short', PORT: '0' },
			timeout: 20_000,
		});
		const error = await run.then(
			() => null,
			(err: { code?: number; stderr?: string }) => err,
		);
		expect(error).not.toBeNull();
		expect(error?.code).not.toBe(0);
		expect(error?.stderr).toContain('JWT_SECRET must be at least 32 characters');
	});
});
