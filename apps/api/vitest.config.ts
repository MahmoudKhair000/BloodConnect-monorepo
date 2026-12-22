import { defineConfig } from 'vitest/config';
import { TEST_DATABASE_URL, TEST_JWT_SECRET } from './test/test-env.js';

export default defineConfig({
	test: {
		include: ['test/**/*.test.ts'],
		globalSetup: ['test/global-setup.ts'],
		setupFiles: ['test/setup.ts'],
		// Set before any app module loads; dotenv never overrides these, so
		// apps/api/.env (the dev database) is not used.
		env: {
			DATABASE_URL: TEST_DATABASE_URL,
			JWT_SECRET: TEST_JWT_SECRET,
		},
		// All files share one database and wipe it between tests.
		fileParallelism: false,
		testTimeout: 20_000,
		hookTimeout: 60_000,
	},
});
