import { expect, type Page } from '@playwright/test';

/** Password of every seeded account (prisma/seed.ts without SEED_PASSWORD). */
export const SEED_PASSWORD = 'Password123!';

export const accounts = {
	admin: 'admin@bloodconnect.local',
	coordinator: 'coordinator@bloodconnect.local',
	verifier: 'verifier@bloodconnect.local',
	/** Lina Ahmad, O+, verified. */
	donorOPositive: 'donor.one@bloodconnect.local',
	/** Maya Khalil, B+, verified. */
	donorBPositive: 'donor.three@bloodconnect.local',
} as const;

export async function signIn(page: Page, portal: 'hospital' | 'donor', email: string) {
	await page.goto(`/${portal}/login`);
	await page.getByLabel('Email address').fill(email);
	await page.getByLabel('Password').fill(SEED_PASSWORD);
	await page.getByRole('button', { name: 'Sign in' }).click();
	await expect(page).toHaveURL(portal === 'hospital' ? /\/hospital\/dashboard$/ : /\/donor$/);
}

export const navigation = (page: Page) => page.getByRole('navigation', { name: 'Primary navigation' });
