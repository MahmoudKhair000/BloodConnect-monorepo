// Changes show up without a full page reload (docs/mvp.md §6, item 6), and the
// layout works on a 360 px phone screen (item 7).
import { expect, test } from '@playwright/test';
import { accounts, navigation, signIn } from './helpers';

test('a new blood request appears in the list without a page reload', async ({ page }) => {
	await signIn(page, 'hospital', accounts.coordinator);
	await navigation(page).getByRole('link', { name: 'Requisitions' }).click();

	// A marker on window disappears if the page fully reloads.
	await page.evaluate(() => {
		(window as unknown as { __noReload: boolean }).__noReload = true;
	});

	const patient = `E2E Patient ${Date.now()}`;
	const dialog = page.getByRole('dialog');
	// In dev mode the first click can land before the page has hydrated; retry.
	await expect(async () => {
		await page.getByRole('button', { name: 'New request' }).click();
		await expect(dialog).toBeVisible({ timeout: 2_000 });
	}).toPass();
	await dialog.getByLabel('Patient name').fill(patient);
	await dialog.getByLabel('Blood group').selectOption('O_NEGATIVE');
	await dialog.getByLabel('Component').selectOption('RED_CELLS');
	await dialog.getByLabel('Units').fill('2');
	await dialog.getByRole('button', { name: 'Create request' }).click();

	await expect(dialog).toHaveCount(0);
	await expect(page.getByRole('cell', { name: patient })).toBeVisible();
	expect(await page.evaluate(() => (window as unknown as { __noReload?: boolean }).__noReload)).toBe(true);
});

test.describe('on a 360 px wide phone', () => {
	test.use({ viewport: { width: 360, height: 740 } });

	test('the navigation opens from the menu button', async ({ page }) => {
		await signIn(page, 'donor', accounts.donorOPositive);

		const openMenu = page.getByRole('button', { name: 'Open navigation' });
		await expect(openMenu).toBeVisible();
		const historyLink = navigation(page).getByRole('link', { name: 'Donation history' });
		await expect(historyLink).not.toBeInViewport();

		await openMenu.click();
		await expect(historyLink).toBeInViewport();
		await historyLink.click();
		await expect(page).toHaveURL(/\/donor\/history$/);
		await expect(historyLink).not.toBeInViewport();
	});

	test('pages do not scroll sideways', async ({ page }) => {
		await signIn(page, 'hospital', accounts.admin);
		for (const path of ['/hospital/dashboard', '/hospital/inventory', '/hospital/requests']) {
			await page.goto(path);
			await expect(page.getByRole('main')).toBeVisible();
			const overflow = await page.evaluate(
				() => document.documentElement.scrollWidth - document.documentElement.clientWidth,
			);
			expect(overflow, `${path} is wider than the screen`).toBeLessThanOrEqual(0);
		}
	});
});
