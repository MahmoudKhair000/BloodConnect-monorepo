import { defineConfig, devices } from '@playwright/test';

// Browser tests for the client against a real API and database.
//
// Playwright starts its own API (port 4100) on the postgres-test database and
// its own Next.js dev server (port 3100), so it doesn't clash with `pnpm dev`
// or the Docker stack (3000/4000). Before the run, the global setup empties
// and re-seeds postgres-test. Start it first with `pnpm test:db:up`.
//
// Don't run the API tests (`pnpm test`) at the same time: both use postgres-test.

const API_PORT = 4100;
const CLIENT_PORT = 3100;
const TEST_DATABASE_URL =
	process.env.TEST_DATABASE_URL
	?? 'postgresql://bloodconnect_test:bloodconnect_test@localhost:5435/bloodconnect_test';

export default defineConfig({
	testDir: './e2e',
	globalSetup: './e2e/global-setup.ts',
	// The tests share one seeded database; some change it (sign-ups, status
	// changes), so they run one at a time in a fixed order.
	workers: 1,
	fullyParallel: false,
	forbidOnly: !!process.env.CI,
	retries: process.env.CI ? 1 : 0,
	timeout: 60_000,
	expect: { timeout: 15_000 },
	reporter: process.env.CI
		? [['github'], ['list'], ['html', { open: 'never' }]]
		: [['list'], ['html', { open: 'never' }]],
	use: {
		baseURL: `http://localhost:${CLIENT_PORT}`,
		trace: 'retain-on-failure',
		screenshot: 'only-on-failure',
	},
	projects: [{ name: 'chromium', use: { ...devices['Desktop Chrome'] } }],
	webServer: [
		{
			name: 'api',
			command: 'pnpm --filter bloodconnect-api exec tsx src/server.ts',
			url: `http://localhost:${API_PORT}/openapi.json`,
			env: {
				DATABASE_URL: TEST_DATABASE_URL,
				JWT_SECRET: 'e2e-only-jwt-secret-that-is-long-enough-0123456789',
				PORT: String(API_PORT),
			},
			reuseExistingServer: false,
			timeout: 60_000,
			stdout: 'ignore',
			stderr: 'pipe',
		},
		{
			name: 'client',
			command: `pnpm exec next dev --port ${CLIENT_PORT}`,
			url: `http://localhost:${CLIENT_PORT}`,
			env: { BLOODCONNECT_API_URL: `http://localhost:${API_PORT}` },
			reuseExistingServer: false,
			timeout: 180_000,
			stdout: 'ignore',
			// next dev prints dev-only warnings (e.g. instant-navigation checks)
			// on every page; switch to 'pipe' when debugging the client.
			stderr: 'ignore',
		},
	],
});
