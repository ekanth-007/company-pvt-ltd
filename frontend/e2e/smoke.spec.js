import { test, expect } from '@playwright/test';

test.describe('Public website and Phase 3 authentication flow', () => {
  test('renders public home and navigates to enquiry and portal sign-in pages', async ({ page }) => {
    await page.goto('/');
    await expect(
      page.getByRole('heading', {
        level: 1,
        name: /Practical Software Engineering & IT Consulting for Growing Businesses/i,
      })
    ).toBeVisible();

    await page.getByRole('link', { name: 'Start an Enquiry' }).first().click();
    await expect(page).toHaveURL(/\/contact$/);

    await page.goto('/auth/sign-in');
    await expect(page).toHaveURL(/\/auth\/sign-in$/);
    await expect(page.getByRole('heading', { name: 'Portal Sign In' })).toBeVisible();
  });

  test('redirects unauthenticated portal routes to sign-in', async ({ page }) => {
    await page.goto('/admin');
    await expect(page).toHaveURL(/\/auth\/sign-in$/);
    await expect(page.getByRole('heading', { name: 'Portal Sign In' })).toBeVisible();

    await page.goto('/employee');
    await expect(page).toHaveURL(/\/auth\/sign-in$/);

    await page.goto('/client');
    await expect(page).toHaveURL(/\/client\/register$/);
  });
});
