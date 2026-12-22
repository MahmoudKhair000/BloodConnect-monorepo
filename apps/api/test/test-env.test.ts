import { describe, expect, it } from 'vitest';
import { assertTestDatabase, TEST_DATABASE_URL } from './test-env.js';

describe('test database guard', () => {
	it('accepts the postgres-test database', () => {
		expect(() => assertTestDatabase(TEST_DATABASE_URL)).not.toThrow();
	});

	it.each([
		['the dev database', 'postgresql://bloodconnect:x@localhost:5434/bloodconnect'],
		['the right port with another database', 'postgresql://u:p@localhost:5435/bloodconnect'],
		['the right database name on another port', 'postgresql://u:p@localhost:5432/bloodconnect_test'],
		['no URL', undefined],
		['a malformed URL', 'not a url'],
	])('refuses %s', (_label, url) => {
		expect(() => assertTestDatabase(url)).toThrow();
	});
});
