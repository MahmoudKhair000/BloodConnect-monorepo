// Signing in and out, and which portal a session can open
// (client acceptance criteria, docs/mvp.md §6, items 2 and 3).
import { expect, test } from '@playwright/test';
import { accounts, signIn } from './helpers';

const signInPrompt = (page: import('@playwright/test').Page) =>
	page.getByRole('heading', { name: 'Sign in to continue' });

test('staff sign in, stay signed in after a reload, and sign out', async ({ page }) => {
	await signIn(page, 'hospital', accounts.admin);
	await expect(page.getByText('HOSPITAL ADMIN', { exact: true })).toBeVisible();

	await page.reload();
	await expect(page).toHaveURL(/\/hospital\/dashboard$/);
	await expect(signInPrompt(page)).toHaveCount(0);

	await page.getByRole('button', { name: 'Sign out' }).click();
	await page.goto('/hospital/dashboard');
	await expect(signInPrompt(page)).toBeVisible();
});

test('donors land in the donor portal', async ({ page }) => {
	await signIn(page, 'donor', accounts.donorOPositive);
	await expect(page.getByRole('heading', { name: 'Welcome, Lina' })).toBeVisible();
	await expect(page.getByText('Blood group: O+')).toBeVisible();
});

test('the session token is an httpOnly cookie, out of reach of page scripts', async ({ page, context }) => {
	await signIn(page, 'hospital', accounts.coordinator);

	const session = (await context.cookies()).find((cookie) => cookie.name === 'bc_session');
	expect(session?.httpOnly).toBe(true);
	expect(session?.sameSite).toBe('Lax');

	const visibleToScripts = await page.evaluate(() => ({
		cookie: document.cookie,
		storage: JSON.stringify({ ...window.localStorage }),
	}));
	expect(visibleToScripts.cookie).not.toContain('bc_session');
	expect(visibleToScripts.storage).not.toContain(session?.value ?? 'no-token');
});

test('a wrong password shows an error and stays on the sign-in page', async ({ page }) => {
	await page.goto('/hospital/login');
	await page.getByLabel('Email address').fill(accounts.admin);
	await page.getByLabel('Password').fill('not-the-password');
	await page.getByRole('button', { name: 'Sign in' }).click();
	// (Next.js adds its own empty role="alert" route announcer, so filter by text.)
	await expect(page.getByRole('alert').filter({ hasText: 'Wrong email or password' })).toBeVisible();
	await expect(page).toHaveURL(/\/hospital\/login$/);
});

test.describe('each portal needs its own kind of account', () => {
	test('signed out, both portals ask to sign in', async ({ page }) => {
		await page.goto('/donor');
		await expect(signInPrompt(page)).toBeVisible();
		await page.goto('/hospital/requests');
		await expect(signInPrompt(page)).toBeVisible();
	});

	test('a donor opening a staff page is asked to sign in', async ({ page }) => {
		await signIn(page, 'donor', accounts.donorOPositive);
		await page.goto('/hospital/inventory');
		await expect(signInPrompt(page)).toBeVisible();
	});

	test('staff opening a donor page are asked to sign in', async ({ page }) => {
		await signIn(page, 'hospital', accounts.coordinator);
		await page.goto('/donor/history');
		await expect(signInPrompt(page)).toBeVisible();
	});
});
