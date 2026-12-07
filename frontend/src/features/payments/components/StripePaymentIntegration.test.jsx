import { QueryClientProvider } from '@tanstack/react-query';
import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { ToastProvider } from '@/components/feedback/ToastProvider';
import { ClientBillingPage } from '@/features/clientPortal/pages/ClientBillingPage';
import * as paymentGatewayService from '@/features/payments/services/paymentGatewayService';
import { http } from '@/services/api/http';
import { createTestQueryClient } from '@/tests/testUtils';

describe('Stripe Checkout Client & Return Verification Integration', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
    vi.unstubAllEnvs();
  });

  afterEach(() => {
    vi.restoreAllMocks();
    vi.unstubAllEnvs();
  });

  it('creates a Stripe Checkout Session and redirects when Stripe Checkout is selected', async () => {
    const user = userEvent.setup();
    vi.stubEnv('VITE_CLIENT_QUOTATIONS_ENDPOINT', '/client/quotations');
    vi.stubEnv('VITE_CLIENT_CONTRACTS_ENDPOINT', '/client/contracts');
    vi.stubEnv('VITE_CLIENT_INVOICES_ENDPOINT', '/client/invoices');
    vi.stubEnv('VITE_PAYMENTS_ENDPOINT', '/v1/payments');

    vi.spyOn(http, 'get').mockImplementation(async (url) => {
      if (url.includes('/client/invoices')) {
        return {
          data: {
            items: [
              {
                id: '81',
                invoiceNumber: 'INV-2026-S081',
                title: 'Cloud Security Audit',
                issueDate: '2026-04-01',
                dueDate: '2026-04-16',
                currency: 'INR',
                subtotal: 10000,
                discountTotal: 0,
                taxTotal: 1800,
                grandTotal: 11800,
                paidAmount: 0,
                balanceDue: 11800,
                paymentStatus: 'UNPAID',
                capabilities: { canSubmitPayment: true, canPrint: true, canDownload: false },
              },
            ],
            payments: [],
            pagination: { page: 1, pageSize: 5, totalItems: 1, totalPages: 1 },
          },
        };
      }
      return { data: { items: [], pagination: { page: 1, pageSize: 5, totalItems: 0, totalPages: 1 } } };
    });

    const createSessionSpy = vi
      .spyOn(paymentGatewayService, 'createStripeCheckoutSession')
      .mockResolvedValue({
        paymentId: 1201,
        sessionId: 'cs_test_ui_1201',
        checkoutUrl: 'https://checkout.stripe.com/c/pay/cs_test_ui_1201',
        publishableKey: 'pk_test_dummy',
        amountMinor: 1180000,
        currency: 'INR',
        status: 'PENDING',
      });
    const redirectSpy = vi
      .spyOn(paymentGatewayService, 'redirectToStripeCheckout')
      .mockImplementation(() => {});

    render(
      <QueryClientProvider client={createTestQueryClient()}>
        <ToastProvider>
          <MemoryRouter initialEntries={['/client/billing?tab=invoices']}>
            <Routes>
              <Route path="/client/billing" element={<ClientBillingPage />} />
            </Routes>
          </MemoryRouter>
        </ToastProvider>
      </QueryClientProvider>
    );

    await user.click(await screen.findByRole('button', { name: /Pay invoice INV-2026-S081/i }));
    const dialog = await screen.findByRole('dialog');

    await user.click(within(dialog).getByRole('radio', { name: /Stripe Checkout/i }));
    await user.click(within(dialog).getByRole('button', { name: /Proceed to Stripe Checkout/i }));

    await waitFor(() => expect(createSessionSpy).toHaveBeenCalledTimes(1));
    expect(redirectSpy).toHaveBeenCalledWith('https://checkout.stripe.com/c/pay/cs_test_ui_1201');
  });

  it('never trusts redirect URL alone: fetches authoritative status on Stripe return URL', async () => {
    vi.stubEnv('VITE_CLIENT_QUOTATIONS_ENDPOINT', '/client/quotations');
    vi.stubEnv('VITE_CLIENT_CONTRACTS_ENDPOINT', '/client/contracts');
    vi.stubEnv('VITE_CLIENT_INVOICES_ENDPOINT', '/client/invoices');
    vi.stubEnv('VITE_PAYMENTS_ENDPOINT', '/v1/payments');

    vi.spyOn(http, 'get').mockResolvedValue({
      data: { items: [], payments: [], pagination: { page: 1, pageSize: 5, totalItems: 0, totalPages: 1 } },
    });

    const statusSpy = vi
      .spyOn(paymentGatewayService, 'fetchPaymentStatus')
      .mockResolvedValue({
        paymentId: 1202,
        receiptNumber: 'ORD-2026-1202',
        status: 'PENDING',
      });

    render(
      <QueryClientProvider client={createTestQueryClient()}>
        <ToastProvider>
          <MemoryRouter initialEntries={['/client/billing?tab=invoices&stripe_status=success&paymentId=1202']}>
            <Routes>
              <Route path="/client/billing" element={<ClientBillingPage />} />
            </Routes>
          </MemoryRouter>
        </ToastProvider>
      </QueryClientProvider>
    );

    await waitFor(() => expect(statusSpy).toHaveBeenCalledWith('1202'));
    expect(await screen.findByText(/Awaiting Stripe Webhook Confirmation/i)).toBeInTheDocument();
    expect(screen.queryByText(/Stripe Payment Confirmed/i)).not.toBeInTheDocument();
  });
});
