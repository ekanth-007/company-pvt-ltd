import { test, expect } from '@playwright/test';

async function signInWithDevMock(page, roleValue, expectedUrlPattern, expectedHeading) {
  await page.goto('/auth/sign-in');
  const devRoleSelect = page.locator('#devRole');
  await expect(devRoleSelect).toBeVisible();
  await devRoleSelect.selectOption(roleValue);
  await page.locator('#password').fill('QaVerification123!');
  await page.getByRole('button', { name: 'Sign In' }).click();

  await expect(page).toHaveURL(expectedUrlPattern);
  await expect(page.getByRole('heading', { level: 1, name: expectedHeading })).toBeVisible();
}

async function assertNoHorizontalOverflow(page) {
  const overflow = await page.evaluate(() => {
    const doc = document.documentElement;
    return doc.scrollWidth - window.innerWidth;
  });
  expect(overflow).toBeLessThanOrEqual(2);
}

test.describe('Phase 10 E2E Critical Flows (Dev Mock Mode)', () => {
  test('visitor enquiry flow validates required inputs and submits in dev mock mode', async ({
    page,
  }) => {
    await page.goto('/contact');
    await expect(page.getByRole('heading', { level: 1, name: 'Contact Friendship' })).toBeVisible();

    // Verify client-side validation marks required fields as aria-invalid
    await page.getByRole('button', { name: /Submit Enquiry/i }).click();
    await expect(page.locator('#name')).toHaveAttribute('aria-invalid', 'true');
    await expect(page.locator('#email')).toHaveAttribute('aria-invalid', 'true');

    // Fill valid enquiry details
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

    await expect(page.getByTestId('enquiry-success-state')).toBeVisible();
    await expect(page.getByText('DEV-MOCK-ENQ')).toBeVisible();
  });

  test('authentication and role landing routes SUPER_ADMIN, EMPLOYEE, and CLIENT cleanly', async ({
    page,
  }) => {
    await signInWithDevMock(page, 'SUPER_ADMIN', /\/admin$/, /Admin Dashboard/i);
    await expect(page.getByRole('link', { name: 'CRM & Leads' })).toBeVisible();
    await expect(page.getByRole('link', { name: 'Projects', exact: true })).toBeVisible();

    await page.getByRole('button', { name: 'Account menu' }).click();
    await page.getByRole('menuitem', { name: 'Sign Out' }).click();
    await expect(page).toHaveURL(/\/auth\/sign-in$/);

    await signInWithDevMock(page, 'EMPLOYEE', /\/employee$/, /Employee Dashboard/i);
    await expect(page.getByRole('link', { name: 'My Tasks', exact: true })).toBeVisible();
    await expect(page.getByRole('link', { name: 'CRM & Leads' })).toHaveCount(0);

    await page.getByRole('button', { name: 'Account menu' }).click();
    await page.getByRole('menuitem', { name: 'Sign Out' }).click();
    await expect(page).toHaveURL(/\/auth\/sign-in$/);

    await signInWithDevMock(page, 'CLIENT', /\/client$/, /Client Dashboard/i);
    await expect(page.getByRole('link', { name: 'Shared Deliverables' }).first()).toBeVisible();
    await expect(page.getByRole('link', { name: 'Support Tickets' }).first()).toBeVisible();
    await expect(page.getByRole('link', { name: 'CRM & Leads' })).toHaveCount(0);
  });

  test('admin CRM, Projects, and Tasks critical journeys work via sidebar navigation', async ({
    page,
  }) => {
    await signInWithDevMock(page, 'SUPER_ADMIN', /\/admin$/, /Admin Dashboard/i);

    // CRM Workspace & Enquiries
    await page.getByRole('link', { name: 'CRM & Leads' }).click();
    await expect(page).toHaveURL(/\/admin\/crm$/);
    await expect(page.getByRole('heading', { level: 1, name: 'CRM Workspace' })).toBeVisible();

    await page.getByRole('link', { name: 'Enquiries' }).first().click();
    await expect(page).toHaveURL(/\/admin\/enquiries$/);
    await expect(page.getByRole('heading', { level: 1, name: 'Enquiries' })).toBeVisible();
    await expect(page.getByText('Aarav Kulkarni')).toBeVisible();

    // Projects list & detail
    await page.getByRole('link', { name: 'Projects' }).first().click();
    await expect(page).toHaveURL(/\/admin\/projects$/);
    await expect(page.getByRole('heading', { level: 1, name: 'Projects' })).toBeVisible();
    await page.getByRole('link', { name: 'Payments Gateway Modernization' }).click();
    await expect(page).toHaveURL(/\/admin\/projects\/prj-201$/);
    await expect(
      page.getByRole('heading', { level: 1, name: 'Payments Gateway Modernization' })
    ).toBeVisible();

    // Tasks workspace (List -> Kanban -> Calendar)
    await page.getByRole('link', { name: 'Tasks' }).first().click();
    await expect(page).toHaveURL(/\/admin\/tasks$/);
    await expect(page.getByText('Implement OAuth2 PKCE callback handler')).toBeVisible();

    await page.getByRole('tab', { name: /Kanban Board/i }).click();
    await expect(page.getByText('Resolve ERP webhook signature mismatch')).toBeVisible();

    await page.getByRole('tab', { name: /Calendar Schedule/i }).click();
    await expect(page.getByRole('tab', { name: /Calendar Schedule/i })).toHaveAttribute(
      'aria-selected',
      'true'
    );
  });

  test('client portal enforces client-visible privacy boundary and excludes internal staff notes', async ({
    page,
  }) => {
    await signInWithDevMock(page, 'CLIENT', /\/client$/, /Client Dashboard/i);

    await expect(page.getByText('Client-Visible Engagement Scope')).toBeVisible();
    await expect(
      page.getByRole('heading', { name: 'Payments Gateway Modernization' })
    ).toBeVisible();
    await expect(page.getByText(/INTERNAL STAFF NOTE/i)).toHaveCount(0);
    await expect(page.getByText(/PCI-DSS pre-audit/i)).toHaveCount(0);

    await page.getByRole('link', { name: 'Project Details' }).first().click();
    await expect(page).toHaveURL(/\/client\/projects\/prj-c1$/);
    await expect(page.getByRole('tab', { name: /Milestones/i })).toBeVisible();
    await expect(page.getByRole('tab', { name: /Shared Deliverables/i })).toBeVisible();

    // Ensure internal-only staff notes or admin sections never leak into the client DOM
    await expect(page.getByText(/INTERNAL STAFF NOTE/i)).toHaveCount(0);
    await expect(page.getByText(/PCI-DSS pre-audit/i)).toHaveCount(0);
    await expect(page.getByRole('link', { name: 'Users & Roles' })).toHaveCount(0);

    await page.getByRole('link', { name: 'Back to Projects' }).click();
    await expect(page).toHaveURL(/\/client\/projects$/);
    await expect(page.getByRole('link', { name: 'Payments Gateway Modernization' })).toBeVisible();
  });

  test('responsive layouts pass without horizontal overflow at mobile (360px), tablet (768px), and desktop (1280px)', async ({
    page,
  }) => {
    // Mobile 360px
    await page.setViewportSize({ width: 360, height: 800 });
    await page.goto('/');
    await assertNoHorizontalOverflow(page);

    const mobileMenuBtn = page.getByRole('button', { name: 'Open navigation menu' });
    await expect(mobileMenuBtn).toBeVisible();
    await mobileMenuBtn.click();
    await expect(page.getByRole('navigation', { name: 'Mobile navigation' })).toBeVisible();
    await page.keyboard.press('Escape');

    await signInWithDevMock(page, 'ADMIN', /\/admin$/, /Admin Dashboard/i);
    await assertNoHorizontalOverflow(page);
    await expect(page.getByRole('button', { name: 'Open Admin Portal menu' })).toBeVisible();

    // Tablet 768px
    await page.setViewportSize({ width: 768, height: 1024 });
    await page.goto('/contact');
    await assertNoHorizontalOverflow(page);

    // Desktop 1280px
    await page.setViewportSize({ width: 1280, height: 800 });
    await page.goto('/');
    await assertNoHorizontalOverflow(page);
    await expect(page.getByRole('navigation', { name: 'Primary navigation' })).toBeVisible();
  });
});
