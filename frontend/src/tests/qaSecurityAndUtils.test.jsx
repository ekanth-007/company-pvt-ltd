import fs from 'node:fs';
import path from 'node:path';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { AxiosError } from 'axios';
import { MemoryRouter } from 'react-router-dom';
import { PublicLayout } from '@/app/layouts/PublicLayout';
import { PortalShell } from '@/app/layouts/PortalShell';
import { ToastProvider } from '@/components/feedback/ToastProvider';
import { FormField } from '@/components/forms/FormField';
import { Button, IconButton } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { Textarea } from '@/components/ui/Textarea';
import { SignInPage } from '@/features/auth/pages/SignInPage';
import { ContactPage } from '@/features/website/pages/ContactPage';
import { formatCurrencyDisplay, formatDate } from '@/lib/utils/formatters';
import { emailSchema, nonEmptyString } from '@/lib/validation/commonSchemas';
import { configureHttpHandlers, getApiBaseUrl, http, normalizeApiError } from '@/services/api/http';

function makeAxiosError({ status, data = {}, headers = {}, hasResponse = true, config = {} }) {
  const err = new AxiosError('Request failed');
  err.config = config;
  if (hasResponse) {
    err.response = {
      status,
      data,
      headers,
      statusText: '',
      config,
    };
  }
  return err;
}

function collectSourceFiles(dirPath) {
  const results = [];
  const entries = fs.readdirSync(dirPath, { withFileTypes: true });
  for (const entry of entries) {
    const fullPath = path.join(dirPath, entry.name);
    if (entry.isDirectory()) {
      if (entry.name === 'tests' || entry.name === 'node_modules') continue;
      results.push(...collectSourceFiles(fullPath));
    } else if (/\.(js|jsx)$/.test(entry.name) && !/\.test\.(js|jsx)$/.test(entry.name)) {
      results.push(fullPath);
    }
  }
  return results;
}

function renderWithProviders(ui, initialEntries = ['/']) {
  const queryClient = new QueryClient({
    defaultOptions: {
      queries: { retry: false },
      mutations: { retry: false },
    },
  });

  return render(
    <QueryClientProvider client={queryClient}>
      <MemoryRouter initialEntries={initialEntries}>
        <ToastProvider>{ui}</ToastProvider>
      </MemoryRouter>
    </QueryClientProvider>
  );
}

describe('Phase 10 QA — Utilities & Validation Edge Cases', () => {
  it('formats valid dates, Date objects, and rejects invalid/empty inputs gracefully', () => {
    expect(formatDate(null)).toBe('—');
    expect(formatDate(undefined)).toBe('—');
    expect(formatDate('')).toBe('—');
    expect(formatDate('not-a-valid-date')).toBe('—');
    expect(formatDate(new Date('invalid'))).toBe('—');

    const formattedIso = formatDate('2026-12-05T10:30:00Z');
    expect(formattedIso).toContain('2026');
    expect(formattedIso).toContain('Dec');

    const formattedDateObj = formatDate(new Date('2026-01-15T00:00:00Z'), {
      year: 'numeric',
      month: 'short',
      day: '2-digit',
      timeZone: 'UTC',
    });
    expect(formattedDateObj).toContain('2026');
    expect(formattedDateObj).toContain('Jan');
  });

  it('formats backend-returned currency amounts for display and handles edge values', () => {
    expect(formatCurrencyDisplay(null)).toBe('—');
    expect(formatCurrencyDisplay(undefined)).toBe('—');
    expect(formatCurrencyDisplay('')).toBe('—');
    expect(formatCurrencyDisplay(Number.NaN)).toBe('—');
    expect(formatCurrencyDisplay('not-a-number')).toBe('—');

    expect(formatCurrencyDisplay(0)).toContain('0');
    expect(formatCurrencyDisplay(150000)).toContain('1,50,000');
    expect(formatCurrencyDisplay('2450.75', 'INR')).toContain('2,450.75');
    expect(formatCurrencyDisplay(-500, 'USD')).toContain('500');
  });

  it('validates nonEmptyString with trimming, min/max boundaries, and required messages', () => {
    const schema = nonEmptyString('Project Name', 3, 10);

    expect(schema.safeParse(undefined).success).toBe(false);
    expect(schema.safeParse(undefined).error.issues[0].message).toBe('Project Name is required');

    expect(schema.safeParse('   ').success).toBe(false);
    expect(schema.safeParse('  ab  ').success).toBe(false);
    expect(schema.safeParse('ab').error.issues[0].message).toBe(
      'Project Name must be at least 3 characters'
    );

    const singleCharSchema = nonEmptyString('Code', 1, 5);
    expect(singleCharSchema.safeParse('').error.issues[0].message).toBe(
      'Code must be at least 1 character'
    );

    expect(schema.safeParse('12345678901').success).toBe(false);
    expect(schema.safeParse('12345678901').error.issues[0].message).toBe(
      'Project Name must be at most 10 characters'
    );

    const valid = schema.safeParse('  Alpha  ');
    expect(valid.success).toBe(true);
    expect(valid.data).toBe('Alpha');
  });

  it('validates emailSchema with trimming, empty rejection, and format errors', () => {
    expect(emailSchema.safeParse(undefined).error.issues[0].message).toBe('Email is required');
    expect(emailSchema.safeParse('   ').success).toBe(false);
    expect(emailSchema.safeParse('user@invalid').error.issues[0].message).toBe(
      'Enter a valid email address'
    );

    const parsed = emailSchema.safeParse('  qa.lead@friendship.example  ');
    expect(parsed.success).toBe(true);
    expect(parsed.data).toBe('qa.lead@friendship.example');
  });
});

describe('Phase 10 QA — HTTP Error Normalization, Handlers & Field Errors', () => {
  afterEach(() => {
    configureHttpHandlers({});
    vi.unstubAllEnvs();
    vi.restoreAllMocks();
  });

  it('normalizes VITE_API_BASE_URL by trimming whitespace and trailing slashes', () => {
    vi.stubEnv('VITE_API_BASE_URL', '  https://api.friendship.example/v1///  ');
    expect(getApiBaseUrl()).toBe('https://api.friendship.example/v1');

    vi.stubEnv('VITE_API_BASE_URL', '   ');
    expect(getApiBaseUrl()).toBe('');
  });

  it('configures centralized Axios defaults with credentials and JSON headers', () => {
    expect(http.defaults.withCredentials).toBe(true);
    expect(http.defaults.timeout).toBe(15000);
    expect(http.defaults.headers.Accept).toBe('application/json');
    expect(http.defaults.headers['Content-Type']).toBe('application/json');
  });

  it('distinguishes 401 UNAUTHORIZED, SESSION_EXPIRED variants, 403 FORBIDDEN, and NETWORK_ERROR', () => {
    const unauthorized = normalizeApiError(makeAxiosError({ status: 401 }));
    expect(unauthorized).toMatchObject({
      status: 401,
      code: 'UNAUTHORIZED',
      isUnauthorized: true,
      isSessionExpired: false,
      isForbidden: false,
      isNetworkError: false,
      fieldErrors: null,
    });

    const expiredByCode = normalizeApiError(
      makeAxiosError({ status: 401, data: { code: 'TOKEN_EXPIRED' } })
    );
    expect(expiredByCode.code).toBe('SESSION_EXPIRED');
    expect(expiredByCode.isSessionExpired).toBe(true);
    expect(expiredByCode.isUnauthorized).toBe(false);

    const expiredByHeader = normalizeApiError(
      makeAxiosError({ status: 401, headers: { 'x-session-expired': 'true' } })
    );
    expect(expiredByHeader.code).toBe('SESSION_EXPIRED');
    expect(expiredByHeader.isSessionExpired).toBe(true);

    const expiredByMessage = normalizeApiError(
      makeAxiosError({ status: 401, data: { message: 'Your session expired due to inactivity.' } })
    );
    expect(expiredByMessage.code).toBe('SESSION_EXPIRED');
    expect(expiredByMessage.isSessionExpired).toBe(true);

    const forbidden = normalizeApiError(makeAxiosError({ status: 403 }));
    expect(forbidden).toMatchObject({
      status: 403,
      code: 'FORBIDDEN',
      isForbidden: true,
      isUnauthorized: false,
      isSessionExpired: false,
    });

    const network = normalizeApiError(
      makeAxiosError({
        hasResponse: false,
        config: { headers: { Authorization: 'Bearer secret-should-not-leak' } },
      })
    );
    expect(network).toMatchObject({
      status: null,
      code: 'NETWORK_ERROR',
      isNetworkError: true,
      isUnauthorized: false,
      isForbidden: false,
      isSessionExpired: false,
    });
    expect(network).not.toHaveProperty('config');
    expect(network).not.toHaveProperty('headers');
  });

  it('preserves cloned server fieldErrors and does not trigger auth callbacks on 422/network errors', async () => {
    const onUnauthorized = vi.fn();
    const onForbidden = vi.fn();
    const onSessionExpired = vi.fn();
    configureHttpHandlers({ onUnauthorized, onForbidden, onSessionExpired });

    const rejectedHandler = http.interceptors.response.handlers[0].rejected;
    const rawFieldErrors = {
      email: 'Email is already registered in CRM.',
      message: 'Please provide additional project scope details.',
    };

    let caughtValidationError;
    try {
      await rejectedHandler(
        makeAxiosError({
          status: 422,
          data: {
            code: 'VALIDATION_FAILED',
            message: 'Validation failed on one or more fields.',
            fieldErrors: rawFieldErrors,
          },
        })
      );
    } catch (err) {
      caughtValidationError = err;
    }

    expect(caughtValidationError).toMatchObject({
      status: 422,
      code: 'VALIDATION_FAILED',
      message: 'Validation failed on one or more fields.',
      fieldErrors: rawFieldErrors,
      isNetworkError: false,
      isUnauthorized: false,
      isForbidden: false,
      isSessionExpired: false,
    });
    expect(caughtValidationError.fieldErrors).not.toBe(rawFieldErrors);

    await expect(rejectedHandler(makeAxiosError({ hasResponse: false }))).rejects.toMatchObject({
      code: 'NETWORK_ERROR',
    });

    expect(onUnauthorized).not.toHaveBeenCalled();
    expect(onForbidden).not.toHaveBeenCalled();
    expect(onSessionExpired).not.toHaveBeenCalled();

    const unknownErr = normalizeApiError(new Error('Unexpected failure'));
    expect(unknownErr).toMatchObject({
      status: null,
      code: 'UNKNOWN_ERROR',
      message: 'Unexpected failure',
      fieldErrors: null,
    });
  });

  it('maps server fieldErrors onto SignInPage form fields with aria-invalid', async () => {
    const user = userEvent.setup();
    vi.stubEnv('VITE_AUTH_SIGNIN_ENDPOINT', '/api/v1/auth/sign-in');

    vi.spyOn(http, 'post').mockRejectedValue({
      status: 422,
      code: 'VALIDATION_FAILED',
      message: 'Please review the highlighted fields.',
      fieldErrors: {
        email: 'Account email is not recognized by the workspace.',
      },
    });

    renderWithProviders(<SignInPage />, ['/auth/sign-in']);

    await user.type(screen.getByLabelText(/Work Email/i), 'unknown@example.com');
    await user.type(screen.getByLabelText(/^Password/i), 'ValidPass123!');
    await user.click(screen.getByRole('button', { name: 'Sign In' }));

    await waitFor(() => {
      expect(
        screen.getByText('Account email is not recognized by the workspace.')
      ).toBeInTheDocument();
    });
    expect(screen.getByLabelText(/Work Email/i)).toHaveAttribute('aria-invalid', 'true');
  });
});

describe('Phase 10 QA — Accessibility Checks (Landmarks, Skip-Links, Labels, Focus)', () => {
  it('renders skip-link, semantic landmarks, and main target in PublicLayout and PortalShell', () => {
    const { unmount } = renderWithProviders(
      <PublicLayout>
        <h1>Public Content</h1>
      </PublicLayout>
    );

    const publicSkipLink = screen.getByRole('link', { name: 'Skip to main content' });
    expect(publicSkipLink).toHaveAttribute('href', '#main-content');
    expect(publicSkipLink.className).toContain('skip-link');
    expect(screen.getByRole('banner')).toBeInTheDocument();
    expect(screen.getByRole('navigation', { name: 'Primary navigation' })).toBeInTheDocument();
    expect(screen.getByRole('main')).toHaveAttribute('id', 'main-content');
    expect(screen.getByRole('contentinfo')).toBeInTheDocument();
    expect(screen.queryByRole('link', { name: /portal sign in/i })).not.toBeInTheDocument();
    expect(screen.queryByRole('link', { name: /client portal/i })).not.toBeInTheDocument();

    unmount();

    renderWithProviders(
      <PortalShell
        portal="CLIENT"
        portalName="Client Portal"
        portalBadge="Client-Visible Workspace"
        navItems={[{ to: '/client', label: 'Dashboard', end: true }]}
      >
        <h1>Client Content</h1>
      </PortalShell>
    );

    const portalSkipLink = screen.getByRole('link', { name: 'Skip to main content' });
    expect(portalSkipLink).toHaveAttribute('href', '#main-content');
    expect(screen.getByRole('complementary')).toBeInTheDocument();
    expect(screen.getByRole('navigation', { name: 'Portal navigation' })).toBeInTheDocument();
    expect(screen.getByRole('main')).toHaveAttribute('id', 'main-content');
  });

  it('associates FormField labels, hints, aria-invalid, and alert errors, with visible focus styles', () => {
    const { rerender } = render(
      <FormField id="company" label="Company Name" hint="Legal entity name">
        <Input />
      </FormField>
    );

    const input = screen.getByLabelText(/Company Name/i);
    expect(input).toHaveAttribute('id', 'company');
    expect(input).toHaveAttribute('aria-describedby', 'company-hint');
    expect(input).not.toHaveAttribute('aria-invalid');
    expect(input.className).toContain('focus-visible:ring-2');
    expect(input.className).toContain('focus-visible:outline-none');

    rerender(
      <FormField id="company" label="Company Name" required error="Company Name is required">
        <Textarea />
      </FormField>
    );

    const textarea = screen.getByLabelText(/Company Name/i);
    expect(textarea).toHaveAttribute('aria-invalid', 'true');
    expect(textarea).toHaveAttribute('aria-describedby', 'company-error');
    expect(textarea.className).toContain('focus-visible:ring-2');
    expect(screen.getByRole('alert')).toHaveTextContent('Company Name is required');

    render(
      <div>
        <Button>Save</Button>
        <IconButton aria-label="Menu">M</IconButton>
      </div>
    );
    expect(screen.getByRole('button', { name: 'Save' }).className).toContain(
      'focus-visible:ring-2'
    );
    expect(screen.getByRole('button', { name: 'Menu' }).className).toContain(
      'focus-visible:ring-2'
    );
  });

  it('marks invalid fields with aria-invalid and accessible alerts on ContactPage validation failure', async () => {
    const user = userEvent.setup();
    renderWithProviders(<ContactPage />, ['/contact']);

    await user.click(screen.getByRole('button', { name: /Submit Enquiry/i }));

    await waitFor(() => {
      expect(screen.getByLabelText(/Full Name/i)).toHaveAttribute('aria-invalid', 'true');
      expect(screen.getByLabelText(/Work Email/i)).toHaveAttribute('aria-invalid', 'true');
      expect(screen.getByLabelText(/Project Details/i)).toHaveAttribute('aria-invalid', 'true');
    });
  });

  it('defines global :focus-visible and .skip-link rules in src/styles/globals.css', () => {
    const globalsCss = fs.readFileSync(
      path.resolve(process.cwd(), 'src/styles/globals.css'),
      'utf8'
    );
    expect(globalsCss).toContain(':focus-visible');
    expect(globalsCss).toContain('.skip-link');
  });
});

describe('Phase 10 QA — Security Boundary & Bundle Hygiene Checks', () => {
  it('ensures .env.example contains only VITE_* keys, omits dev-mock flags, and stores zero secrets', () => {
    const envPath = path.resolve(process.cwd(), '.env.example');
    const envContent = fs.readFileSync(envPath, 'utf8');
    expect(envContent).not.toContain('VITE_ENABLE_DEV_MOCKS');

    const lines = envContent
      .split(/\r?\n/)
      .map((line) => line.trim())
      .filter((line) => line && !line.startsWith('#'));

    expect(lines.length).toBeGreaterThan(0);

    for (const line of lines) {
      const eqIndex = line.indexOf('=');
      expect(eqIndex).toBeGreaterThan(0);
      const key = line.slice(0, eqIndex);
      const value = line.slice(eqIndex + 1);

      expect(key).toMatch(/^VITE_[A-Z0-9_]+$/);
      expect(key).not.toMatch(
        /(SECRET|PRIVATE_KEY|API_KEY|ACCESS_TOKEN|REFRESH_TOKEN|JWT_KEY|CLIENT_SECRET|DB_PASSWORD)/
      );
      expect(value).not.toMatch(/(secret|token|password|AIza|sk_live|sk_test|ghp_)/i);

      if (key === 'VITE_API_BASE_URL') {
        expect(value).toBe('http://localhost:8080/api');
      } else {
        expect(value).toBe('');
      }
    }
  });

  it('scans src/ non-test files for zero hardcoded secrets, private keys, or role storage authority', () => {
    const srcRoot = path.resolve(process.cwd(), 'src');
    const sourceFiles = collectSourceFiles(srcRoot);
    expect(sourceFiles.length).toBeGreaterThan(10);

    const secretPatterns = [
      /AIza[0-9A-Za-z\-_]{35}/,
      /sk_live_[0-9A-Za-z]{16,}/,
      /sk_test_[0-9A-Za-z]{16,}/,
      /ghp_[0-9A-Za-z]{20,}/,
      /xox[baprs]-[0-9A-Za-z-]{10,}/,
      /-----BEGIN (RSA |EC |OPENSSH )?PRIVATE KEY-----/,
      /Bearer\s+[A-Za-z0-9\-_]+\.[A-Za-z0-9\-_]+\.[A-Za-z0-9\-_]+/,
    ];

    for (const filePath of sourceFiles) {
      const content = fs.readFileSync(filePath, 'utf8');
      for (const pattern of secretPatterns) {
        expect(content, `Secret pattern ${pattern} matched in ${filePath}`).not.toMatch(pattern);
      }

      // Role/auth authority must never be persisted to or read from localStorage/sessionStorage,
      // and tokens must never be stored in cross-tab localStorage.
      expect(
        content,
        `Unexpected localStorage role/token usage in ${filePath}`
      ).not.toMatch(/localStorage\.(getItem|setItem)\([^)]*(role|token|jwt|user|permission)/i);
      expect(
        content,
        `Unexpected sessionStorage role/user authority usage in ${filePath}`
      ).not.toMatch(/sessionStorage\.(getItem|setItem)\([^)]*(role|user|permission)/i);
    }
  });
});
