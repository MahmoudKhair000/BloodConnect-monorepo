// The donor side: registering, and only seeing compatible requests without
// patient names (docs/mvp.md §6, item 4).
import { randomUUID } from 'node:crypto';
import { expect, test } from '@playwright/test';
import { SEED_PASSWORD, accounts, navigation, signIn } from './helpers';

test('a new donor without a blood group registers, signs in and sees no matches', async ({ page }) => {
	const email = `e2e-${randomUUID()}@test.local`;

	await page.goto('/donor/register');
	await page.getByLabel('First name').fill('Playwright');
	await page.getByLabel('Last name').fill('Donor');
	await page.getByLabel('Email address').fill(email);
	await page.getByLabel('Phone number').fill('+962-79-555-0199');
	await page.getByLabel('Password').fill(SEED_PASSWORD);
	await page.getByRole('button', { name: 'Create account' }).click();
	await expect(page.getByRole('status')).toContainText('Account created');

	await signIn(page, 'donor', email);
	await expect(page.getByRole('heading', { name: 'Welcome, Playwright' })).toBeVisible();
	await expect(page.getByText('Blood group: Not provided')).toBeVisible();
	await expect(page.getByText('No open requests currently match your blood group.')).toBeVisible();
});

test('a donor only sees compatible open requests, without patient names', async ({ page }) => {
	// Maya (B+). The seed has open requests for every blood group.
	await signIn(page, 'donor', accounts.donorBPositive);

	const table = page.getByRole('table');
	await expect(table).toBeVisible();
	const groups = await table.locator('tbody tr td:nth-child(2)').allInnerTexts();
	expect(groups.length).toBeGreaterThan(0);
	// B+ red cells, whole blood and platelets can only go to B+ and AB+ patients;
	// B plasma to B and O patients. A-group patients are never a match.
	for (const group of groups) {
		expect(['A+', 'A-']).not.toContain(group.trim());
	}
	await expect(page.getByText(/Sample Patient/)).toHaveCount(0);

	await navigation(page).getByRole('link', { name: 'Blood requests' }).click();
	await expect(page).toHaveURL(/\/donor\/donate$/);
	await expect(page.getByText(/Sample Patient/)).toHaveCount(0);
});
