import { test, expect } from '@playwright/test';
import fs from 'node:fs';
import path from 'node:path';

const SCREENSHOT_DIR =
  'C:\\Users\\ekana\\.gemini\\antigravity\\brain\\101a7ad3-59a0-4b7a-87f2-e649714d7df5\\scratch\\screenshots';

const PUBLIC_ROUTES = [
  { path: '/', heading: /Practical Software Engineering & IT Consulting/i },
  { path: '/about', heading: /Building Strong Connections Through Technology/i },
  { path: '/services', heading: /Software Engineering & IT Consulting Services/i },
  { path: '/services/custom-software', heading: /Custom Software/i },
  { path: '/it-consulting', heading: /Technology Advisory Grounded in Engineering Reality/i },
  { path: '/industries', heading: /Tailored Technology Solutions Across Growing Sectors/i },
  { path: '/technologies', heading: /Proven, Maintainable Technologies Chosen for Long-Term Fit/i },
  { path: '/portfolio', heading: /Solution Portfolio & Architecture Blueprints/i },
  { path: '/case-studies', heading: /Case Study Templates/i },
  {
    path: '/case-studies/unified-client-and-delivery-operations-portal',
    heading: /Unified Client & Delivery Operations Portal/i,
  },
  { path: '/pricing', heading: /Engagement Models & Commercial Scoping/i },
  { path: '/blog', heading: /Blog & Technical Perspectives/i },
  {
    path: '/blog/contract-first-delivery-for-react-and-spring-boot-teams',
    heading: /Contract-First Delivery for React and Spring Boot Teams/i,
  },
  { path: '/careers', heading: /Build Reliable Software & Advisory With Us/i },
  {
    path: '/careers/full-stack-react-java-engineer',
    heading: /Full-Stack Engineer \(React & Spring Boot\)/i,
  },
  { path: '/contact', heading: /Contact Friendship/i },
  { path: '/faq', heading: /Frequently Asked Questions/i },
  { path: '/privacy', heading: /Privacy Policy \(Draft Template\)/i },
  { path: '/terms', heading: /Terms of Use \(Draft Template\)/i },
  { path: '/auth/sign-in', heading: /Portal Sign In/i },
  { path: '/client/register', heading: /Create Client Account/i },
];

const VIEWPORTS = [
  { name: 'desktop', width: 1280, height: 800 },
  { name: 'tablet', width: 768, height: 1024 },
  { name: 'mobile', width: 390, height: 844 },
];

async function setupOfflineSafeMocks(page) {
  await page.route('**/*', (route) => {
    const url = route.request().url();
    if (url.startsWith('https://fonts.googleapis.com') || url.startsWith('https://fonts.gstatic.com')) {
      return route.fulfill({ status: 200, contentType: 'text/css', body: '' });
    }
    if (url.includes('/api/auth/me')) {
      return route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({ user: null }),
      });
    }
    return route.continue();
  });
}

function attachRuntimeMonitors(page) {
  const consoleErrors = [];
  const pageErrors = [];
  const failedRequests = [];

  page.on('console', (msg) => {
    if (msg.type() === 'error') {
      const loc = msg.location()?.url || '';
      if (loc.includes('fonts.googleapis.com') || loc.includes('fonts.gstatic.com')) {
        return;
      }
      consoleErrors.push(`${msg.text()} (${loc || 'unknown'})`);
    }
  });
  page.on('pageerror', (err) => {
    pageErrors.push(String(err));
  });
  page.on('response', (res) => {
    if (res.status() >= 400 && !res.url().includes('/api/')) {
      failedRequests.push(`${res.status()} ${res.url()}`);
    }
  });

  return { consoleErrors, pageErrors, failedRequests };
}

test.describe('Motion, hover, lazy loading & responsive verification', () => {
  test('verifies all public routes across desktop, tablet, and mobile with zero overflow or errors', async ({
    page,
  }) => {
    test.setTimeout(120_000);
    fs.mkdirSync(SCREENSHOT_DIR, { recursive: true });
    await setupOfflineSafeMocks(page);
    const { consoleErrors, pageErrors, failedRequests } = attachRuntimeMonitors(page);

    for (const vp of VIEWPORTS) {
      await page.setViewportSize({ width: vp.width, height: vp.height });

      for (const route of PUBLIC_ROUTES) {
        await page.goto(route.path, { waitUntil: 'domcontentloaded' });
        await expect(
          page.getByRole('heading', { level: 1, name: route.heading })
        ).toBeVisible();

        const overflow = await page.evaluate(
          () => document.documentElement.scrollWidth - window.innerWidth
        );
        expect(overflow, `Horizontal overflow on ${route.path} (${vp.name})`).toBeLessThanOrEqual(
          2
        );
      }

      // Capture Home & Portfolio screenshots on each viewport
      await page.goto('/', { waitUntil: 'load' });
      await page.waitForTimeout(700);
      await page.screenshot({
        path: path.join(SCREENSHOT_DIR, `home-${vp.name}.png`),
        fullPage: false,
      });

      await page.goto('/portfolio', { waitUntil: 'load' });
      await page.waitForTimeout(600);
      await page.screenshot({
        path: path.join(SCREENSHOT_DIR, `portfolio-${vp.name}.png`),
        fullPage: false,
      });
    }

    expect(consoleErrors, 'Console errors').toEqual([]);
    expect(pageErrors, 'Uncaught page errors').toEqual([]);
    expect(failedRequests, 'Failed asset requests').toEqual([]);
  });

  test('verifies scroll reveals, CLS stability, hover states, FAQ accordion, and reduced-motion accessibility', async ({
    page,
  }) => {
    fs.mkdirSync(SCREENSHOT_DIR, { recursive: true });
    await setupOfflineSafeMocks(page);
    const { consoleErrors, pageErrors, failedRequests } = attachRuntimeMonitors(page);
    await page.setViewportSize({ width: 1280, height: 800 });

    await page.addInitScript(() => {
      window.__clsScore = 0;
      if (typeof PerformanceObserver === 'function') {
        try {
          const observer = new PerformanceObserver((list) => {
            for (const entry of list.getEntries()) {
              if (!entry.hadRecentInput) {
                window.__clsScore += entry.value;
              }
            }
          });
          observer.observe({ type: 'layout-shift', buffered: true });
        } catch {
          // Ignore if unsupported
        }
      }
    });

    await page.goto('/', { waitUntil: 'load' });
    await page.waitForTimeout(700);

    // Scroll to bottom so all IntersectionObserver reveals complete
    await page.evaluate(async () => {
      const step = 500;
      for (let y = 0; y <= document.body.scrollHeight; y += step) {
        window.scrollTo(0, y);
        await new Promise((r) => setTimeout(r, 120));
      }
    });
    await page.waitForTimeout(650);

    const lastSectionOpacity = await page
      .locator('#home-industries-heading')
      .evaluate((el) => getComputedStyle(el).opacity);
    expect(Number(lastSectionOpacity)).toBeGreaterThan(0.95);

    const cls = await page.evaluate(() => window.__clsScore ?? 0);
    expect(cls).toBeLessThan(0.1);

    // Hover navbar link & navigate cleanly
    const servicesNav = page
      .getByRole('navigation', { name: 'Primary navigation' })
      .getByRole('link', { name: 'Services' });
    await servicesNav.hover();
    await servicesNav.click();
    await expect(page).toHaveURL(/\/services$/);
    await expect(
      page.getByRole('heading', { level: 1, name: /Software Engineering & IT Consulting Services/i })
    ).toBeVisible();

    // Category filter interaction works smoothly
    await page.getByRole('button', { name: 'Security & Trust' }).click();
    await expect(page.getByRole('heading', { name: 'Cybersecurity' })).toBeVisible();

    // Portfolio hover zoom interaction + screenshot
    await page.goto('/portfolio', { waitUntil: 'load' });
    await page.waitForTimeout(450);
    const firstCard = page.locator('.home-blueprint__cell').first();
    await firstCard.hover();
    await page.waitForTimeout(300);
    await page.screenshot({
      path: path.join(SCREENSHOT_DIR, 'portfolio-hover-desktop.png'),
      fullPage: false,
    });

    // FAQ accordion smooth expand/collapse
    await page.goto('/faq', { waitUntil: 'load' });
    const ndaButton = page.getByRole('button', {
      name: /Can we sign an NDA before sharing detailed architecture/i,
    });
    await expect(ndaButton).toHaveAttribute('aria-expanded', 'false');
    await ndaButton.click();
    await expect(ndaButton).toHaveAttribute('aria-expanded', 'true');

    // Reduced-motion mode keeps content immediately visible
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.goto('/about', { waitUntil: 'load' });
    const storyHeading = page.getByRole('heading', { name: /Our Purpose & Story/i });
    await expect(storyHeading).toBeVisible();

    expect(consoleErrors).toEqual([]);
    expect(pageErrors).toEqual([]);
    expect(failedRequests).toEqual([]);
  });
});
