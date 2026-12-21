import { test, expect } from '@playwright/test';

async function signInViaUi(page, email, password, expectedUrlPattern, expectedHeading) {
  await page.goto('/auth/sign-in');
  await page.locator('#email').fill(email);
  await page.locator('#password').fill(password);
  await page.getByRole('button', { name: 'Sign In' }).click();

  await expect(page).toHaveURL(expectedUrlPattern, { timeout: 15000 });
  await expect(page.getByRole('heading', { level: 1, name: expectedHeading })).toBeVisible({
    timeout: 15000,
  });
}

async function assertNoHorizontalOverflow(page) {
  const overflow = await page.evaluate(() => {
    const doc = document.documentElement;
    return doc.scrollWidth - window.innerWidth;
  });
  expect(overflow).toBeLessThanOrEqual(2);
}

test.describe('Phase 10 E2E Critical Flows (Live API & Responsive UI)', () => {
  const adminEmail = process.env.E2E_ADMIN_EMAIL || 'friendship@gmail.com';
  const adminPassword = process.env.E2E_ADMIN_PASSWORD || '';

  test('visitor enquiry flow validates required inputs and submits to live backend', async ({
    page,
  }) => {
    await page.goto('/contact');
    await expect(page.getByRole('heading', { level: 1, name: 'Contact Friendship' })).toBeVisible();

    await page.getByRole('button', { name: /Submit Enquiry/i }).click();
    await expect(page.locator('#name')).toHaveAttribute('aria-invalid', 'true');
    await expect(page.locator('#email')).toHaveAttribute('aria-invalid', 'true');

    await page.locator('#name').fill('Riya Kulkarni');
    await page.locator('#email').fill('riya.kulkarni@example.in');
    await page.locator('#phone').fill('+91 98220 12345');
    await page.locator('#company').fill('Deccan Fintech Pvt. Ltd.');

    await page.locator('#serviceInterest').click();
    await page.getByRole('option', { name: 'Web Applications' }).click();

    await page.locator('#budgetRange').click();
    await page.getByRole('option', { name: 'INR 5L – 15L' }).click();

    await page.locator('#timeline').click();
    await page.getByRole('option', { name: /1–3 months/i }).click();

    await page
      .locator('#message')
      .fill(
        'Looking to modernize our customer onboarding portal with React and Spring Boot microservices.'
      );
    await page.locator('#consent').check();

    await page.getByRole('button', { name: /Submit Enquiry/i }).click();

    await expect(page.getByTestId('enquiry-success-state')).toBeVisible({ timeout: 15000 });
  });

  test('admin CRM, Projects, and Tasks journeys work via sidebar navigation', async ({
    page,
  }) => {
    test.skip(!adminPassword, 'Set E2E_ADMIN_PASSWORD to run authenticated admin critical flow.');

    await signInViaUi(page, adminEmail, adminPassword, /\/admin$/, /Admin Dashboard/i);

    await page.getByRole('link', { name: 'CRM & Leads' }).click();
    await expect(page).toHaveURL(/\/admin\/crm$/);
    await expect(page.getByRole('heading', { level: 1, name: 'CRM Workspace' })).toBeVisible();

    await page.getByRole('link', { name: 'Enquiries' }).first().click();
    await expect(page).toHaveURL(/\/admin\/enquiries$/);
    await expect(page.getByRole('heading', { level: 1, name: 'Enquiries' })).toBeVisible();

    await page.getByRole('link', { name: 'Projects' }).first().click();
    await expect(page).toHaveURL(/\/admin\/projects$/);
    await expect(page.getByRole('heading', { level: 1, name: 'Projects' })).toBeVisible();

    await page.getByRole('link', { name: 'Tasks' }).first().click();
    await expect(page).toHaveURL(/\/admin\/tasks$/);
    await page.getByRole('tab', { name: /Kanban Board/i }).click();
    await page.getByRole('tab', { name: /Calendar Schedule/i }).click();
    await expect(page.getByRole('tab', { name: /Calendar Schedule/i })).toHaveAttribute(
      'aria-selected',
      'true'
    );
  });

  test('responsive layouts pass without horizontal overflow at mobile (360px), tablet (768px), and desktop (1280px)', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 360, height: 800 });
    await page.goto('/');
    await assertNoHorizontalOverflow(page);

    const mobileMenuBtn = page.getByRole('button', { name: 'Open navigation menu' });
    await expect(mobileMenuBtn).toBeVisible();
    await mobileMenuBtn.click();
    await expect(page.getByRole('navigation', { name: 'Mobile navigation' })).toBeVisible();
    await page.keyboard.press('Escape');

    if (adminPassword) {
      await signInViaUi(page, adminEmail, adminPassword, /\/admin$/, /Admin Dashboard/i);
      await assertNoHorizontalOverflow(page);
      await expect(page.getByRole('button', { name: 'Open Admin Portal menu' })).toBeVisible();
    }

    await page.setViewportSize({ width: 768, height: 1024 });
    await page.goto('/contact');
    await assertNoHorizontalOverflow(page);

    await page.setViewportSize({ width: 1280, height: 800 });
    await page.goto('/');
    await assertNoHorizontalOverflow(page);
    await expect(page.getByRole('navigation', { name: 'Primary navigation' })).toBeVisible();
  });
});
