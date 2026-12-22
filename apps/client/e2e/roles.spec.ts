// What each staff role can see (docs/mvp.md §6, item 5): coordinators get no
// verify/reject actions; only admins get the Staff page and inventory controls.
import { expect, test } from '@playwright/test';
import { accounts, navigation, signIn } from './helpers';

test.describe('coordinator', () => {
	test.beforeEach(async ({ page }) => {
		await signIn(page, 'hospital', accounts.coordinator);
	});

	test('the Staff page is disabled in the navigation', async ({ page }) => {
		const staff = navigation(page).getByText('Staff', { exact: true });
		await expect(staff).toHaveAttribute('aria-disabled', 'true');
		await expect(navigation(page).getByRole('link', { name: 'Staff', exact: true })).toHaveCount(0);
	});

	test('sees inventory without adjustment controls', async ({ page }) => {
		await navigation(page).getByRole('link', { name: 'Inventory' }).click();
		await expect(page.getByRole('table')).toBeVisible();
		await expect(page.getByRole('button', { name: 'Manage' })).toHaveCount(0);
	});

	test('sees donations without verify or reject actions', async ({ page }) => {
		await navigation(page).getByRole('link', { name: 'Donations' }).click();
		// The seed has scheduled donations, so a coordinator can collect.
		await expect(page.getByRole('button', { name: 'Collect' }).first()).toBeVisible();
		await expect(page.getByRole('button', { name: 'Verify' })).toHaveCount(0);
		await expect(page.getByRole('button', { name: 'Reject' })).toHaveCount(0);
	});
});

test.describe('medical verifier', () => {
	test('sees verify and reject actions on donations', async ({ page }) => {
		await signIn(page, 'hospital', accounts.verifier);
		await navigation(page).getByRole('link', { name: 'Donations' }).click();
		// The seed has collected donations waiting for verification.
		await expect(page.getByRole('button', { name: 'Verify' }).first()).toBeVisible();
		await expect(page.getByRole('button', { name: 'Reject' }).first()).toBeVisible();
	});
});

test.describe('hospital admin', () => {
	test.beforeEach(async ({ page }) => {
		await signIn(page, 'hospital', accounts.admin);
	});

	test('can open the Staff page', async ({ page }) => {
		await navigation(page).getByRole('link', { name: 'Staff', exact: true }).click();
		await expect(page).toHaveURL(/\/hospital\/staff$/);
		await expect(page.getByText(accounts.coordinator)).toBeVisible();
	});

	test('sees inventory adjustment controls', async ({ page }) => {
		await navigation(page).getByRole('link', { name: 'Inventory' }).click();
		await expect(page.getByRole('button', { name: 'Manage' }).first()).toBeVisible();
	});
});
