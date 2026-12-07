import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { AppProviders } from '@/app/providers/AppProviders';
import { CareerDetailPage } from '@/features/website/pages/CareerDetailPage';
import { CareersPage } from '@/features/website/pages/CareersPage';
import { ContactPage } from '@/features/website/pages/ContactPage';
import { FaqPage } from '@/features/website/pages/FaqPage';
import { PrivacyPage } from '@/features/website/pages/PrivacyPage';
import { TermsPage } from '@/features/website/pages/TermsPage';
import { http } from '@/services/api/http';
import { createTestQueryClient } from '@/tests/testUtils';

if (typeof Element !== 'undefined') {
  if (!Element.prototype.hasPointerCapture) {
    Element.prototype.hasPointerCapture = () => false;
  }
  if (!Element.prototype.releasePointerCapture) {
    Element.prototype.releasePointerCapture = () => {};
  }
  if (!Element.prototype.scrollIntoView) {
    Element.prototype.scrollIntoView = () => {};
  }
}

function renderWebsiteRoute(ui, initialEntry = '/') {
  const queryClient = createTestQueryClient();
  return render(
    <AppProviders queryClient={queryClient}>
      <MemoryRouter initialEntries={[initialEntry]}>{ui}</MemoryRouter>
    </AppProviders>
  );
}

async function fillValidContactForm(user) {
  await user.type(screen.getByLabelText(/Full Name/i), 'Aarav Kulkarni');
  await user.type(screen.getByLabelText(/Work Email/i), 'aarav@example.com');
  await user.type(screen.getByLabelText(/Phone Number/i), '+91 9876543210');
  await user.type(screen.getByLabelText(/Company \/ Organization/i), 'Kulkarni Systems');

  await user.click(screen.getByRole('combobox', { name: /Service Interest/i }));
  await user.click(await screen.findByRole('option', { name: 'Web Applications' }));

  await user.click(screen.getByRole('combobox', { name: /Budget Range/i }));
  await user.click(await screen.findByRole('option', { name: 'INR 5L – 15L' }));

  await user.click(screen.getByRole('combobox', { name: /Target Timeline/i }));
  await user.click(await screen.findByRole('option', { name: '1–3 months' }));

  await user.type(
    screen.getByLabelText(/Project Details/i),
    'We need a customer-facing web portal and Spring Boot integration for our Pune operations.'
  );

  await user.click(screen.getByRole('checkbox', { name: /I consent to Friendship/i }));
}

describe('Phase 2 Public Website — Engage, Careers, Contact, FAQ & Legal Pages', () => {
  afterEach(() => {
    vi.unstubAllEnvs();
    vi.restoreAllMocks();
  });

  it('renders CareersPage with template notice, culture principles, and department filtering', async () => {
    const user = userEvent.setup();
    renderWebsiteRoute(<CareersPage />, '/careers');

    expect(
      screen.getByRole('heading', { name: /Build Reliable Software & Advisory With Us/i })
    ).toBeInTheDocument();
    expect(
      screen.getByText(/Illustrative Role Templates — Direct Applications Pending API Contract/i)
    ).toBeInTheDocument();
    expect(screen.getByText('Engineering Craft & Reliability')).toBeInTheDocument();
    expect(screen.getByText('Full-Stack Engineer (React & Spring Boot)')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Design' }));
    expect(screen.getByText('Product UI/UX Designer')).toBeInTheDocument();
    expect(screen.queryByText('Full-Stack Engineer (React & Spring Boot)')).not.toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'All' }));
    expect(screen.getByText('Full-Stack Engineer (React & Spring Boot)')).toBeInTheDocument();
  });

  it('renders CareerDetailPage with responsibilities, API-contract notice, and unknown-slug fallback', () => {
    renderWebsiteRoute(
      <Routes>
        <Route path="/careers/:slug" element={<CareerDetailPage />} />
      </Routes>,
      '/careers/full-stack-react-java-engineer'
    );

    expect(
      screen.getByRole('heading', { name: 'Full-Stack Engineer (React & Spring Boot)' })
    ).toBeInTheDocument();
    expect(screen.getByText('Key Responsibilities')).toBeInTheDocument();
    expect(screen.getByText('Core Qualifications')).toBeInTheDocument();
    expect(
      screen.getByText(/Online Applications Paused — Backend Careers API Contract Pending/i)
    ).toBeInTheDocument();
    expect(
      screen.getByRole('button', { name: /Applications Unavailable \(Pending API\)/i })
    ).toBeDisabled();

    renderWebsiteRoute(
      <Routes>
        <Route path="/careers/:slug" element={<CareerDetailPage />} />
      </Routes>,
      '/careers/non-existent-role'
    );

    expect(screen.getByText('Role Template Not Found')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /Back to Careers/i })).toHaveAttribute(
      'href',
      '/careers'
    );
  });

  it('validates required ContactPage fields on client submit', async () => {
    const user = userEvent.setup();
    renderWebsiteRoute(<ContactPage />, '/contact');

    await user.click(screen.getByRole('button', { name: /Submit Enquiry/i }));

    expect(await screen.findByText(/Full name must be at least 2 characters/i)).toBeInTheDocument();
    expect(screen.getByText(/Enter a valid email address/i)).toBeInTheDocument();
    expect(screen.getByText(/Please select a service interest/i)).toBeInTheDocument();
    expect(screen.getByText(/Please select an indicative budget range/i)).toBeInTheDocument();
    expect(screen.getByText(/Please select a target timeline/i)).toBeInTheDocument();
    expect(screen.getByText(/Project details must be at least 20 characters/i)).toBeInTheDocument();
    expect(
      screen.getByText(/Please confirm consent so our team can respond to your enquiry/i)
    ).toBeInTheDocument();
  });

  it('shows recoverable error and preserves form inputs when no endpoint is configured', async () => {
    const user = userEvent.setup();
    vi.stubEnv('VITE_PUBLIC_ENQUIRY_ENDPOINT', '');

    renderWebsiteRoute(<ContactPage />, '/contact');
    await fillValidContactForm(user);

    await user.click(screen.getByRole('button', { name: /Submit Enquiry/i }));

    expect(
      await screen.findByText(/Submission failed — your form details were preserved/i)
    ).toBeInTheDocument();
    expect(
      screen.getAllByText(/Enquiry submission is not connected to a backend endpoint yet/i).length
    ).toBeGreaterThanOrEqual(1);
    expect(screen.getByLabelText(/Full Name/i)).toHaveValue('Aarav Kulkarni');
    expect(screen.getByRole('button', { name: /Retry/i })).toBeInTheDocument();
  });

  it('submits successfully via configured endpoint with default message, toast feedback, and reset flow', async () => {
    const user = userEvent.setup();
    vi.stubEnv('VITE_PUBLIC_ENQUIRY_ENDPOINT', '/public/enquiries');

    const postSpy = vi.spyOn(http, 'post').mockResolvedValueOnce({
      data: {
        id: 'ENQ-API-101',
      },
    });

    renderWebsiteRoute(<ContactPage />, '/contact');

    await fillValidContactForm(user);
    await user.click(screen.getByRole('button', { name: /Submit Enquiry/i }));

    await waitFor(() => {
      expect(postSpy).toHaveBeenCalledTimes(1);
    });
    expect(
      await screen.findByText(/Thank You — Your Enquiry Has Been Received/i)
    ).toBeInTheDocument();
    expect(screen.getByText(/Reference ID: ENQ-API-101/i)).toBeInTheDocument();
    expect(screen.getByText('Enquiry submitted')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /Send Another Enquiry/i }));
    expect(screen.getByLabelText(/Full Name/i)).toHaveValue('');
  });

  it('submits to configured VITE_PUBLIC_ENQUIRY_ENDPOINT and maps server validation fieldErrors', async () => {
    const user = userEvent.setup();
    vi.stubEnv('VITE_PUBLIC_ENQUIRY_ENDPOINT', '/public/enquiries');

    const postSpy = vi
      .spyOn(http, 'post')
      .mockRejectedValueOnce({
        status: 422,
        code: 'VALIDATION_ERROR',
        message: 'Please correct the highlighted enquiry fields.',
        fieldErrors: {
          email: 'Disposable email domains are not accepted.',
        },
      })
      .mockResolvedValueOnce({
        data: {
          referenceId: 'ENQ-2026-042',
          message: 'Enquiry logged with our Pune consulting desk.',
        },
      });

    renderWebsiteRoute(<ContactPage />, '/contact');
    await fillValidContactForm(user);

    await user.click(screen.getByRole('button', { name: /Submit Enquiry/i }));

    expect(
      await screen.findByText('Disposable email domains are not accepted.')
    ).toBeInTheDocument();
    expect(
      screen.getByText(/Submission failed — your form details were preserved/i)
    ).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /Submit Enquiry/i }));

    await waitFor(() => {
      expect(postSpy).toHaveBeenCalledTimes(2);
    });
    expect(postSpy).toHaveBeenLastCalledWith(
      '/public/enquiries',
      expect.objectContaining({
        name: 'Aarav Kulkarni',
        email: 'aarav@example.com',
        serviceInterest: 'web-applications',
        budgetRange: '5l-15l',
        timeline: '1-3-months',
        consent: true,
      })
    );
    expect(await screen.findByText(/Reference ID: ENQ-2026-042/i)).toBeInTheDocument();
    expect(
      screen.getAllByText('Enquiry logged with our Pune consulting desk.').length
    ).toBeGreaterThanOrEqual(1);
  });

  it('renders FaqPage with placeholder notice, accessible accordion toggles, and search/empty state', async () => {
    const user = userEvent.setup();
    renderWebsiteRoute(<FaqPage />, '/faq');

    expect(
      screen.getByText(/Reviewed Content Placeholders — Informational Guidance Only/i)
    ).toBeInTheDocument();

    const firstQuestionBtn = screen.getByRole('button', {
      name: /How does Friendship start a new software or consulting engagement\?/i,
    });
    expect(firstQuestionBtn).toHaveAttribute('aria-expanded', 'true');

    await user.click(firstQuestionBtn);
    expect(firstQuestionBtn).toHaveAttribute('aria-expanded', 'false');

    const ndaBtn = screen.getByRole('button', {
      name: /Can we sign an NDA before sharing detailed architecture/i,
    });
    expect(ndaBtn).toHaveAttribute('aria-expanded', 'false');
    await user.click(ndaBtn);
    expect(ndaBtn).toHaveAttribute('aria-expanded', 'true');

    const searchInput = screen.getByLabelText(/Search questions/i);
    await user.type(searchInput, 'xyznonexistenttopic');
    expect(screen.getByText('No matching questions found')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /Clear filters/i }));
    expect(
      screen.getByRole('button', {
        name: /Why does the website show budget ranges instead of fixed public prices\?/i,
      })
    ).toBeInTheDocument();
  });

  it('renders PrivacyPage and TermsPage with reviewed placeholder and non-legal-advice notices', () => {
    renderWebsiteRoute(<PrivacyPage />, '/privacy');
    expect(
      screen.getByRole('heading', { name: /Privacy Policy \(Draft Template\)/i })
    ).toBeInTheDocument();
    expect(screen.getByText(/Draft Policy Placeholder — Not Legal Advice/i)).toBeInTheDocument();
    expect(screen.getByText(/does not constitute legal advice/i)).toBeInTheDocument();
    expect(
      screen.getByRole('heading', { name: '1. Overview & Placeholder Scope' })
    ).toBeInTheDocument();

    renderWebsiteRoute(<TermsPage />, '/terms');
    expect(
      screen.getByRole('heading', { name: /Terms of Use \(Draft Template\)/i })
    ).toBeInTheDocument();
    expect(screen.getByText(/Draft Terms Placeholder — Not Legal Advice/i)).toBeInTheDocument();
    expect(screen.getAllByText(/does not constitute legal advice/i).length).toBeGreaterThanOrEqual(
      1
    );
    expect(
      screen.getByRole('heading', { name: '1. Placeholder Status & Acceptance' })
    ).toBeInTheDocument();
  });
});
