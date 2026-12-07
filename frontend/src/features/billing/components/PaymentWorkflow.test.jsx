import { QueryClientProvider } from '@tanstack/react-query';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { ToastProvider } from '@/components/feedback/ToastProvider';
import { AuthContext } from '@/features/auth/providers/AuthProvider';
import { BillingOverviewPage } from '@/features/billing/pages/BillingOverviewPage';
import { ClientBillingPage } from '@/features/clientPortal/pages/ClientBillingPage';
import * as razorpayCheckout from '@/features/payments/services/razorpayCheckout';
import { http } from '@/services/api/http';
import { createTestQueryClient } from '@/tests/testUtils';

function renderWithProviders(ui, { route = '/', user = null } = {}) {
  const queryClient = createTestQueryClient();
  return render(
    <QueryClientProvider client={queryClient}>
      <AuthContext.Provider value={{ user }}>
        <ToastProvider>
          <MemoryRouter initialEntries={[route]}>
            <Routes>
              <Route path="*" element={ui} />
            </Routes>
          </MemoryRouter>
        </ToastProvider>
      </AuthContext.Provider>
    </QueryClientProvider>
  );
}

describe('Client-to-Company Payment & Admin Verification Workflow', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
    vi.unstubAllEnvs();
  });

  afterEach(() => {
    vi.restoreAllMocks();
    vi.unstubAllEnvs();
  });

  it('launches Razorpay Checkout from ClientBillingPage and verifies payment via backend', async () => {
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
                id: 101,
                invoiceNumber: 'INV-2026-0101',
                title: 'Portal Build Phase 1',
                issueDate: '2026-04-01',
                dueDate: '2026-04-15',
                currency: 'INR',
                subtotal: 50000,
                discountTotal: 0,
                taxTotal: 9000,
                grandTotal: 59000,
                paidAmount: 0,
                balanceDue: 59000,
                paymentStatus: 'UNPAID',
                paymentRecords: [],
                capabilities: { canPreview: true, canPrint: true, canSubmitPayment: true },
              },
            ],
            summary: {
              currency: 'INR',
              totalInvoiced: 59000,
              totalPaid: 0,
              outstandingBalance: 59000,
            },
          },
        };
      }
      if (url.includes('/v1/payments/501/status')) {
        return {
          data: {
            paymentId: 501,
            receiptNumber: 'RCPT-2026-0501',
            status: 'SETTLED',
          },
        };
      }
      return { data: { items: [] } };
    });

    const postSpy = vi.spyOn(http, 'post').mockImplementation(async (url) => {
      if (url.endsWith('/create-order')) {
        return {
          data: {
            paymentId: 501,
            razorpayOrderId: 'order_101',
            razorpayKeyId: 'rzp_test_101',
            amountInPaise: 5900000,
            currency: 'INR',
          },
        };
      }
      return {
        data: {
          paymentId: 501,
          receiptNumber: 'RCPT-2026-0501',
          status: 'SETTLED',
        },
      };
    });

    vi.spyOn(razorpayCheckout, 'openRazorpayCheckout').mockResolvedValue({
      razorpay_order_id: 'order_101',
      razorpay_payment_id: 'pay_101',
      razorpay_signature: 'sig_101',
    });

    renderWithProviders(<ClientBillingPage />, {
      route: '/client/billing',
      user: { id: 4, role: 'CLIENT', roles: ['CLIENT'], permissions: ['client:access'] },
    });

    await user.click(await screen.findByRole('tab', { name: /Invoices & Payment Status/i }));
    expect(screen.getAllByRole('button', { name: /Pay Now/i }).length).toBeGreaterThanOrEqual(1);

    await user.click(screen.getByRole('button', { name: /Pay invoice INV-2026-0101/i }));
    await user.click(await screen.findByRole('button', { name: /Proceed to Razorpay Checkout/i }));

    await waitFor(() => expect(postSpy).toHaveBeenCalledTimes(2));
    expect(postSpy).toHaveBeenNthCalledWith(
      1,
      '/v1/payments/create-order',
      expect.objectContaining({
        invoiceId: 101,
        amount: 59000,
      })
    );
    expect(postSpy).toHaveBeenNthCalledWith(2, '/v1/payments/verify', {
      razorpay_order_id: 'order_101',
      razorpay_payment_id: 'pay_101',
      razorpay_signature: 'sig_101',
    });
  });

  it('allows Admin BillingOverviewPage to record invoice payments and verify submitted payments', async () => {
    const user = userEvent.setup();
    vi.stubEnv('VITE_BILLING_INVOICES_ENDPOINT', '/billing/invoices');
    vi.stubEnv('VITE_BILLING_PAYMENTS_ENDPOINT', '/billing/payments');

    vi.spyOn(http, 'get').mockImplementation(async (url) => {
      if (url.includes('/billing/invoices')) {
        return {
          data: {
            items: [
              {
                id: 101,
                invoiceNumber: 'INV-2026-0101',
                title: 'Portal Build Phase 1',
                clientName: 'Acme Corp',
                issueDate: '2026-04-01',
                dueDate: '2026-04-15',
                currency: 'INR',
                grandTotal: 59000,
                paidAmount: 0,
                balanceDue: 59000,
                paymentStatus: 'UNPAID',
                capabilities: { canPreview: true, canPrint: true, canRecordPayment: true },
              },
            ],
            summary: {
              currency: 'INR',
              totalInvoiced: 59000,
              totalPaid: 0,
              outstandingBalance: 59000,
              overdueCount: 0,
            },
          },
        };
      }
      if (url.includes('/billing/payments')) {
        return {
          data: {
            items: [
              {
                id: 501,
                receiptNumber: 'SUB-2026-0001',
                referenceNumber: 'UTR-99887766',
                invoiceId: 101,
                invoiceNumber: 'INV-2026-0101',
                clientName: 'Acme Corp',
                paidAt: '2026-04-02T10:00:00Z',
                amount: 59000,
                currency: 'INR',
                paymentMethodLabel: 'UPI',
                status: 'PENDING_VERIFICATION',
                capabilities: { canVerify: true },
              },
            ],
          },
        };
      }
      return { data: { items: [] } };
    });

    const postSpy = vi.spyOn(http, 'post').mockResolvedValue({
      data: { item: { id: 502, receiptNumber: 'RCPT-2026-0001', status: 'SETTLED' } },
    });
    const patchSpy = vi.spyOn(http, 'patch').mockResolvedValue({
      data: {
        item: { id: 501, receiptNumber: 'RCPT-2026-0002', status: 'SETTLED' },
        message: 'Payment verified.',
      },
    });

    renderWithProviders(<BillingOverviewPage />, {
      route: '/admin/billing',
      user: { id: 1, role: 'ADMIN', roles: ['ADMIN'], permissions: ['billing:read', 'billing:write'] },
    });

    await user.click(await screen.findByRole('button', { name: /Record payment for INV-2026-0101/i }));
    await user.type(await screen.findByLabelText(/Transaction Reference \/ UTR Number/i), 'NEFT-112233');
    await user.click(screen.getByRole('button', { name: /^Record Payment$/i }));

    await waitFor(() => expect(postSpy).toHaveBeenCalledTimes(1));
    expect(postSpy).toHaveBeenCalledWith(
      '/billing/invoices/101/payments',
      expect.objectContaining({
        amount: 59000,
        referenceNumber: 'NEFT-112233',
      })
    );

    await user.click(screen.getByRole('tab', { name: /Payment Records/i }));
    await user.click(await screen.findByRole('button', { name: /Verify payment UTR-99887766/i }));

    await waitFor(() => expect(patchSpy).toHaveBeenCalledTimes(1));
    expect(patchSpy).toHaveBeenCalledWith('/billing/payments/501/verify', {
      action: 'APPROVE',
      notes: undefined,
    });
  });

  it('opens direct advance Razorpay dialog when client has 0 unpaid invoices and allows Admin Create Invoice', async () => {
    const user = userEvent.setup();
    vi.stubEnv('VITE_CLIENT_QUOTATIONS_ENDPOINT', '/client/quotations');
    vi.stubEnv('VITE_CLIENT_CONTRACTS_ENDPOINT', '/client/contracts');
    vi.stubEnv('VITE_CLIENT_INVOICES_ENDPOINT', '/client/invoices');
    vi.stubEnv('VITE_BILLING_INVOICES_ENDPOINT', '/billing/invoices');
    vi.stubEnv('VITE_BILLING_PAYMENTS_ENDPOINT', '/billing/payments');
    vi.stubEnv('VITE_PAYMENTS_ENDPOINT', '/v1/payments');

    vi.spyOn(http, 'get').mockImplementation(async (url) => {
      if (url.includes('/v1/payments/601/status')) {
        return { data: { paymentId: 601, receiptNumber: 'RCPT-2026-0601', status: 'SETTLED' } };
      }
      return { data: { items: [], payments: [] } };
    });
    const postSpy = vi.spyOn(http, 'post').mockImplementation(async (url) => {
      if (url.endsWith('/create-order')) {
        return {
          data: {
            paymentId: 601,
            razorpayOrderId: 'order_adv_601',
            razorpayKeyId: 'rzp_test_601',
            amountInPaise: 499900,
            currency: 'INR',
          },
        };
      }
      if (url.endsWith('/verify')) {
        return { data: { paymentId: 601, status: 'SETTLED' } };
      }
      return { data: { item: { id: 701, invoiceNumber: 'INV-NEW' } } };
    });
    vi.spyOn(razorpayCheckout, 'openRazorpayCheckout').mockResolvedValue({
      razorpay_order_id: 'order_adv_601',
      razorpay_payment_id: 'pay_adv_601',
      razorpay_signature: 'sig_adv_601',
    });

    const clientView = renderWithProviders(<ClientBillingPage />, {
      route: '/client/billing',
      user: { id: 4, role: 'CLIENT', roles: ['CLIENT'], permissions: ['client:access'] },
    });

    await user.click(await screen.findByRole('button', { name: /Pay Now/i }));
    await user.type(await screen.findByLabelText(/Amount \(INR\)/i), '4999');
    await user.click(screen.getByRole('button', { name: /Proceed to Razorpay Checkout/i }));

    await waitFor(() => expect(postSpy).toHaveBeenCalledTimes(2));
    expect(postSpy).toHaveBeenNthCalledWith(
      1,
      '/v1/payments/create-order',
      expect.objectContaining({ invoiceId: null, amount: 4999 })
    );
    clientView.unmount();

    // Admin Create Invoice flow
    renderWithProviders(<BillingOverviewPage />, {
      route: '/admin/billing',
      user: { id: 1, role: 'ADMIN', roles: ['ADMIN'], permissions: ['billing:read', 'billing:write'] },
    });

    await user.click(await screen.findByRole('button', { name: /Create Invoice/i }));
    await user.type(await screen.findByLabelText(/Client Organization Name/i), 'Beta Corp');
    await user.type(screen.getByLabelText(/Invoice Title/i), 'Website Booking');
    await user.click(screen.getByRole('button', { name: /Issue Invoice/i }));

    await waitFor(() => expect(postSpy).toHaveBeenCalledTimes(3));
    expect(postSpy).toHaveBeenLastCalledWith(
      '/billing/invoices',
      expect.objectContaining({ clientName: 'Beta Corp', title: 'Website Booking' })
    );
  });
});
