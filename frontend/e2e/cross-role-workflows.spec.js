import { test, expect } from '@playwright/test';

async function signInViaUi(page, email, password, expectedUrlRegex, headingRegex) {
  await page.goto('/auth/sign-in');
  await page.locator('#email').fill(email);
  await page.locator('#password').fill(password);
  const [signInRes] = await Promise.all([
    page.waitForResponse((res) => res.url().includes('/api/auth/sign-in') && res.request().method() === 'POST'),
    page.getByRole('button', { name: 'Sign In' }).click(),
  ]);
  expect(signInRes.status()).toBe(200);
  const signInJson = await signInRes.json().catch(() => ({}));
  await expect(page).toHaveURL(expectedUrlRegex, { timeout: 15000 });
  if (headingRegex) {
    await expect(page.getByRole('heading', { level: 1, name: headingRegex })).toBeVisible({
      timeout: 15000,
    });
  }
  return signInJson?.accessToken || '';
}

async function signOutViaUi(page) {
  await page.evaluate(() => window.scrollTo(0, 0));
  await page.getByRole('button', { name: 'Account menu' }).click();
  await page.getByRole('menuitem', { name: 'Sign Out' }).click();
  await expect(page).toHaveURL(/\/(auth|client)\/sign-in/, { timeout: 10000 });
}

test.describe('Phase 10–12 Cross-Role Live Synchronization E2E (E-Commerce Workflow)', () => {
  const adminEmail = process.env.E2E_ADMIN_EMAIL || 'friendship@gmail.com';
  const adminPassword = process.env.E2E_ADMIN_PASSWORD || '';

  test('verifies real multi-role E-Commerce project lifecycle across Admin, Client, Project Manager, and Employee', async ({
    page,
  }) => {
    test.setTimeout(120000);
    test.skip(!adminPassword, 'Set E2E_ADMIN_PASSWORD to run live backend+UI cross-role verification.');

    const suffix = Date.now();
    const pmEmail = `pm.e2e.${suffix}@friendship.test`;
    const empEmail = `emp.e2e.${suffix}@friendship.test`;
    const clientEmail = `client.e2e.${suffix}@retailco.test`;
    const orgName = `RetailCo Live ${suffix}`;
    const pass = 'StrongPass@123';
    const projectTitle = `E-Commerce Website Development ${suffix}`;
    const taskTitle = `Build Cart & Checkout UI ${suffix}`;

    // 1. Admin logs in via UI and verifies Admin Dashboard loads live data
    const adminToken = await signInViaUi(page, adminEmail, adminPassword, /\/admin$/, /Admin Dashboard/i);

    // Admin creates PM, Employee, and Client via /admin/users UI
    await page.goto('/admin/users');
    await expect(page.getByRole('heading', { level: 1, name: /Users, Roles & Permissions/i })).toBeVisible();

    const createdUserIds = {};
    for (const u of [
      { name: `PM Live ${suffix}`, email: pmEmail, role: 'PROJECT_MANAGER', dept: 'Delivery' },
      { name: `Emp Live ${suffix}`, email: empEmail, role: 'EMPLOYEE', dept: 'Engineering' },
      { name: `Client Live ${suffix}`, email: clientEmail, role: 'CLIENT', dept: orgName },
    ]) {
      await page.getByRole('button', { name: 'Create User' }).first().click();
      await page.locator('#user-form-name').fill(u.name);
      await page.locator('#user-form-email').fill(u.email);
      await page.locator('#user-form-role').selectOption(u.role);
      await page.locator('#user-form-status').selectOption('ACTIVE');
      await page.locator('#user-form-department').fill(u.dept);
      await page.locator('#user-form-password').fill(pass);

      const [createUserRes] = await Promise.all([
        page.waitForResponse((res) => res.url().includes('/api/admin/users') && res.request().method() === 'POST'),
        page.locator('form').last().getByRole('button', { name: 'Create User' }).click(),
      ]);
      expect(createUserRes.status()).toBe(201);
      const userJson = await createUserRes.json();
      createdUserIds[u.role] = userJson.id;

      await page.locator('#users-search').fill(u.email);
      await expect(page.getByText(u.email).first()).toBeVisible({ timeout: 10000 });
    }

    // Create Client Organization and link Client User as Primary Contact via live backend API
    const orgRes = await page.request.post('http://localhost:8080/api/clients', {
      headers: { Authorization: `Bearer ${adminToken}` },
      data: {
        name: orgName,
        industry: 'E-Commerce',
        status: 'ACTIVE',
        billingEmail: clientEmail,
      },
    });
    expect(orgRes.status()).toBe(201);
    const orgJson = await orgRes.json();
    const orgId = orgJson?.item?.id;
    expect(orgId).toBeTruthy();

    const contactRes = await page.request.post(`http://localhost:8080/api/clients/${orgId}/contacts`, {
      headers: { Authorization: `Bearer ${adminToken}` },
      data: {
        fullName: `Client Live ${suffix}`,
        email: clientEmail,
        isPrimary: true,
        userId: createdUserIds.CLIENT,
      },
    });
    expect(contactRes.status()).toBe(201);

    await signOutViaUi(page);

    // 2. Client logs in and submits "E-Commerce Website Development" (₹1,00,000 / 30 days)
    await signInViaUi(page, clientEmail, pass, /\/client$/, /Client Dashboard/i);
    await page.goto('/client/requests');
    await page.locator('#cr-title').fill(projectTitle);
    await page
      .locator('#cr-desc')
      .fill(
        'User Authentication, Product Management, Shopping Cart, Order Management, Payment Integration, Admin Dashboard, Responsive Frontend'
      );
    await page.locator('#cr-budget').fill('100000');
    const targetDeadline = new Date(Date.now() + 30 * 86400000).toISOString().slice(0, 10);
    await page.locator('#cr-deadline').fill(targetDeadline);
    await page.getByRole('button', { name: /Submit Project Request/i }).click();
    await expect(page.getByText(projectTitle)).toBeVisible({ timeout: 10000 });
    await signOutViaUi(page);

    // 3. Admin receives notification, approves Project Request & assigns PM
    await signInViaUi(page, adminEmail, adminPassword, /\/admin$/, /Admin Dashboard/i);
    await page.goto('/admin/project-requests');
    const reqHeading = page.getByText(projectTitle);
    await expect(reqHeading).toBeVisible({ timeout: 10000 });
    await page
      .locator('div', { has: reqHeading })
      .getByRole('button', { name: /Approve & Assign PM/i })
      .first()
      .click();
    await page.locator('#pr-pm-select').selectOption(String(createdUserIds.PROJECT_MANAGER));
    const [approveRes] = await Promise.all([
      page.waitForResponse(
        (res) => res.url().includes('/api/project-requests/') && res.url().endsWith('/decision')
      ),
      page.getByRole('button', { name: /Approve & Create Project/i }).click(),
    ]);
    expect(approveRes.status()).toBe(200);
    const approveJson = await approveRes.json();
    const projectId = approveJson.createdProjectId;
    expect(projectId).toBeTruthy();
    await expect(page.getByRole('link', { name: new RegExp(`Open Project`, 'i') }).first()).toBeVisible({
      timeout: 10000,
    });
    await signOutViaUi(page);

    // 4. PM logs in, sees Delivery Workspace & assigned project, creates task via UI dropdowns for Employee
    await signInViaUi(page, pmEmail, pass, /\/admin$/, /Admin Dashboard/i);
    await expect(page.getByText('Delivery Workspace', { exact: true })).toBeVisible({ timeout: 10000 });
    await page.goto('/admin/company');
    await expect(page.getByRole('heading', { level: 1, name: /Company Structure, Teams/i })).toBeVisible({
      timeout: 10000,
    });
    await page.goto('/admin/projects');
    await expect(page.getByText(projectTitle)).toBeVisible({ timeout: 10000 });

    await page.goto('/admin/tasks');
    await page.getByRole('button', { name: /New Task/i }).click();
    await page.locator('#task-form-title').fill(taskTitle);
    await page.locator('#task-form-description').fill('Implement responsive storefront cart drawer & checkout UI');
    await page.locator('#task-form-priority').selectOption('HIGH');
    await page.locator('#task-form-due-date').fill(targetDeadline);
    await page.locator('#task-form-member-select').selectOption(String(createdUserIds.EMPLOYEE));
    await page.locator('#task-form-project-select').selectOption(String(projectId));
    await page.getByRole('button', { name: 'Create Task' }).click();
    await expect(page.getByRole('link', { name: taskTitle })).toBeVisible({ timeout: 10000 });
    await signOutViaUi(page);

    // 5. Employee logs in, sees assigned task, starts it & submits for review via UI
    await signInViaUi(page, empEmail, pass, /\/employee$/, /Employee Dashboard/i);
    await page.goto('/employee/tasks');
    await expect(page.getByRole('heading', { level: 1, name: /My Tasks/i })).toBeVisible();
    await page.getByRole('link', { name: taskTitle }).click();
    await expect(page.getByRole('heading', { level: 1, name: taskTitle }).or(page.getByText(taskTitle).first())).toBeVisible();
    await page.getByRole('button', { name: /Start Task/i }).click();
    await expect(page.getByRole('button', { name: /Submit for Review/i })).toBeVisible({ timeout: 10000 });
    await page.getByPlaceholder(/Describe completed changes/i).fill('Cart & checkout flows implemented and verified.');
    await page.getByRole('button', { name: /Submit for Review/i }).click();
    await expect(page.getByText(/Under Review|REVIEW/i).first()).toBeVisible({ timeout: 10000 });
    await signOutViaUi(page);

    // 6. PM reviews & approves submitted task via Review Queue UI
    await signInViaUi(page, pmEmail, pass, /\/admin$/, /Admin Dashboard/i);
    await page.goto('/admin/tasks');
    await page.getByRole('tab', { name: /Review Queue/i }).click();
    await expect(page.getByRole('link', { name: taskTitle })).toBeVisible({ timeout: 10000 });
    await page.getByRole('button', { name: /^Approve$/i }).first().click();
    await expect(page.getByRole('link', { name: taskTitle })).toHaveCount(0, { timeout: 10000 });
    await signOutViaUi(page);

    // 7. Client verifies approved project is visible on Client Portal
    await signInViaUi(page, clientEmail, pass, /\/client$/, /Client Dashboard/i);
    await page.goto('/client/projects');
    await expect(page.getByText(projectTitle)).toBeVisible({ timeout: 10000 });
    await signOutViaUi(page);
  });
});
