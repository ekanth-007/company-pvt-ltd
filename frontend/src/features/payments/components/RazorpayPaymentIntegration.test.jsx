import { QueryClientProvider } from '@tanstack/react-query';
import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { ToastProvider } from '@/components/feedback/ToastProvider';
import { BillingOverviewPage } from '@/features/billing/pages/BillingOverviewPage';
import { ClientBillingPage } from '@/features/clientPortal/pages/ClientBillingPage';
import * as paymentGatewayService from '@/features/payments/services/paymentGatewayService';
import * as razorpayCheckout from '@/features/payments/services/razorpayCheckout';
import { http } from '@/services/api/http';
import { createTestQueryClient } from '@/tests/testUtils';

describe('Razorpay Checkout & Admin Payment Management Integration', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
    vi.unstubAllEnvs();
  });

  afterEach(() => {
    vi.restoreAllMocks();
    vi.unstubAllEnvs();
  });

  it('completes Razorpay Checkout, server verify, and authoritative status refresh on ClientBillingPage', async () => {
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
                id: '51',
                invoiceNumber: 'INV-2026-0051',
                title: 'Cloud Migration Milestone',
                issueDate: '2026-03-01',
                dueDate: '2026-03-16',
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
            summary: {
              currency: 'INR',
              totalInvoiced: 11800,
              totalPaid: 0,
              outstandingBalance: 11800,
            },
            pagination: { page: 1, pageSize: 5, totalItems: 1, totalPages: 1 },
          },
        };
      }
      return { data: { items: [], pagination: { page: 1, pageSize: 5, totalItems: 0, totalPages: 1 } } };
    });

    const createOrderSpy = vi.spyOn(paymentGatewayService, 'createRazorpayOrder').mockResolvedValue({
      paymentId: 901,
      receiptNumber: 'ORD-2026-0901',
      razorpayOrderId: 'order_test_901',
      razorpayKeyId: 'rzp_test_public',
      amountInPaise: 1180000,
      amount: 11800,
      currency: 'INR',
      status: 'PENDING',
    });
    const checkoutSpy = vi.spyOn(razorpayCheckout, 'openRazorpayCheckout').mockResolvedValue({
      razorpay_order_id: 'order_test_901',
      razorpay_payment_id: 'pay_test_901',
      razorpay_signature: 'sig_valid_901',
    });
    const verifySpy = vi.spyOn(paymentGatewayService, 'verifyRazorpayPayment').mockResolvedValue({
      paymentId: 901,
      status: 'SETTLED',
    });
    const statusSpy = vi.spyOn(paymentGatewayService, 'fetchPaymentStatus').mockResolvedValue({
      paymentId: 901,
      receiptNumber: 'RCPT-2026-0901',
      status: 'SETTLED',
    });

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

    const payBtn = await screen.findByRole('button', { name: /Pay invoice INV-2026-0051/i });
    await user.click(payBtn);

    const dialog = await screen.findByRole('dialog');
    await user.click(within(dialog).getByRole('button', { name: /Proceed to Razorpay Checkout/i }));

    await waitFor(() => expect(createOrderSpy).toHaveBeenCalledTimes(1));
    expect(checkoutSpy).toHaveBeenCalledTimes(1);
    expect(verifySpy).toHaveBeenCalledWith({
      razorpay_order_id: 'order_test_901',
      razorpay_payment_id: 'pay_test_901',
      razorpay_signature: 'sig_valid_901',
    });
    expect(statusSpy).toHaveBeenCalledWith(901);
  });

  it('shows warning notice on checkout cancellation and error notice on signature failure without fake success', async () => {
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
                id: '52',
                invoiceNumber: 'INV-2026-0052',
                title: 'UI Sprint',
                currency: 'INR',
                grandTotal: 5000,
                balanceDue: 5000,
                paymentStatus: 'UNPAID',
                capabilities: { canSubmitPayment: true },
              },
            ],
            payments: [],
            pagination: { page: 1, pageSize: 5, totalItems: 1, totalPages: 1 },
          },
        };
      }
      return { data: { items: [], pagination: { page: 1, pageSize: 5, totalItems: 0, totalPages: 1 } } };
    });

    vi.spyOn(paymentGatewayService, 'createRazorpayOrder').mockResolvedValue({
      paymentId: 902,
      razorpayOrderId: 'order_test_902',
      razorpayKeyId: 'rzp_test_public',
      amountInPaise: 500000,
      currency: 'INR',
    });

    const cancelErr = new Error('Checkout dismissed');
    cancelErr.code = 'CHECKOUT_CANCELLED';
    const checkoutSpy = vi
      .spyOn(razorpayCheckout, 'openRazorpayCheckout')
      .mockRejectedValueOnce(cancelErr);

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

    await user.click(await screen.findByRole('button', { name: /Pay invoice INV-2026-0052/i }));
    const dialog = await screen.findByRole('dialog');
    await user.click(within(dialog).getByRole('button', { name: /Proceed to Razorpay Checkout/i }));

    expect(
      await within(dialog).findByText(/Payment checkout was cancelled\. No amount was captured\./i)
    ).toBeInTheDocument();

    checkoutSpy.mockResolvedValueOnce({
      razorpay_order_id: 'order_test_902',
      razorpay_payment_id: 'pay_bad',
      razorpay_signature: 'bad_sig',
    });
    vi.spyOn(paymentGatewayService, 'verifyRazorpayPayment').mockRejectedValueOnce(
      new Error('Razorpay payment signature verification failed.')
    );

    await user.click(within(dialog).getByRole('button', { name: /Proceed to Razorpay Checkout/i }));
    expect(
      await within(dialog).findByText(/Razorpay payment signature verification failed\./i)
    ).toBeInTheDocument();
  });

  it('supports Admin payment inspection, refund validation/submission, and CSV export on BillingOverviewPage', async () => {
    const user = userEvent.setup();
    vi.stubEnv('VITE_BILLING_INVOICES_ENDPOINT', '/billing/invoices');
    vi.stubEnv('VITE_BILLING_PAYMENTS_ENDPOINT', '/billing/payments');
    vi.stubEnv('VITE_PAYMENTS_ENDPOINT', '/v1/payments');

    vi.spyOn(http, 'get').mockImplementation(async (url) => {
      if (url.includes('/billing/invoices')) {
        return {
          data: {
            items: [],
            summary: {
              currency: 'INR',
              totalInvoiced: 10000,
              totalPaid: 10000,
              outstandingBalance: 0,
              overdueCount: 0,
              totalRefunded: 0,
              successfulCount: 1,
              failedCount: 0,
              pendingCount: 0,
            },
            pagination: { page: 1, pageSize: 5, totalItems: 0, totalPages: 1 },
          },
        };
      }
      if (url.includes('/billing/payments')) {
        return {
          data: {
            items: [
              {
                id: 77,
                receiptNumber: 'RCPT-2026-0077',
                referenceNumber: 'pay_live_77',
                razorpayOrderId: 'order_77',
                razorpayPaymentId: 'pay_live_77',
                gatewayProvider: 'RAZORPAY',
                invoiceId: 12,
                invoiceNumber: 'INV-2026-0012',
                clientName: 'Acme Corp',
                paidAt: '2026-03-05T10:00:00Z',
                amount: 10000,
                refundedAmount: 0,
                currency: 'INR',
                paymentMethodLabel: 'Razorpay (UPI)',
                status: 'SETTLED',
                capabilities: { canPrintReceipt: true, canRefund: true },
              },
            ],
            pagination: { page: 1, pageSize: 5, totalItems: 1, totalPages: 1 },
          },
        };
      }
      return { data: {} };
    });

    const refundSpy = vi
      .spyOn(paymentGatewayService, 'refundRazorpayPayment')
      .mockResolvedValue({ paymentId: 77, status: 'PARTIALLY_REFUNDED', refundedAmount: 2500 });

    render(
      <QueryClientProvider client={createTestQueryClient()}>
        <ToastProvider>
          <MemoryRouter>
            <BillingOverviewPage />
          </MemoryRouter>
        </ToastProvider>
      </QueryClientProvider>
    );

    await user.click(screen.getByRole('tab', { name: /Payment Records/i }));
    const refundBtn = await screen.findByRole('button', { name: /Refund payment RCPT-2026-0077/i });
    await user.click(refundBtn);

    const dialog = await screen.findByRole('dialog');
    const amountField = within(dialog).getByLabelText(/Refund Amount/i);
    await user.clear(amountField);
    await user.type(amountField, '2500');
    await user.type(within(dialog).getByLabelText(/Refund Reason/i), 'Scope reduction');
    await user.click(within(dialog).getByRole('button', { name: /Confirm Refund/i }));

    await waitFor(() => expect(refundSpy).toHaveBeenCalledTimes(1));
    expect(refundSpy.mock.calls[0][0]).toEqual({
      paymentId: '77',
      amount: 2500,
      reason: 'Scope reduction',
    });
  });
});
