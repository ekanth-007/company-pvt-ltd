import { test, expect } from '@playwright/test';

test.describe('Phase 1 foundation shells', () => {
  test('renders public home and navigates to auth placeholder', async ({ page }) => {
    await page.goto('/');
    await expect(
      page.getByRole('heading', { name: /Friendship — IT Services & IT Consulting Platform/i })
    ).toBeVisible();

    await page.getByRole('link', { name: 'Portal Access' }).click();
    await expect(page).toHaveURL(/\/auth\/sign-in$/);
    await expect(page.getByRole('heading', { name: /Portal Sign In/i })).toBeVisible();
  });

  test('renders admin, employee, and client layout shells', async ({ page }) => {
    await page.goto('/admin');
    await expect(page.getByRole('heading', { name: /Admin Portal Foundation/i })).toBeVisible();

    await page.goto('/employee');
    await expect(page.getByRole('heading', { name: /Employee Portal Foundation/i })).toBeVisible();

    await page.goto('/client');
    await expect(page.getByRole('heading', { name: /Client Portal Foundation/i })).toBeVisible();
  });
});
