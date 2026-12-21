import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { AppProviders } from '@/app/providers/AppProviders';
import { ROLES } from '@/lib/constants/roles';
import { http } from '@/services/api/http';
import { PaymentButton } from '@/features/payments/components/PaymentButton';
import * as razorpayCheckout from '@/features/payments/services/razorpayCheckout';
import { createTestQueryClient, renderWithRouter } from '@/tests/testUtils';

describe('Payment Security, Idempotency & Webhook Polling', () => {
  afterEach(() => {
    vi.unstubAllEnvs();
    vi.restoreAllMocks();
  });

  it('auto-attaches X-Idempotency-Key on payment POSTs and reuses it cleanly across 401 refresh retries', () => {
    const requestHandler = http.interceptors.request.handlers.find((h) => h && typeof h.fulfilled === 'function');
    expect(requestHandler).toBeTruthy();

    const firstConfig = requestHandler.fulfilled({
      method: 'post',
      url: '/v1/payments/create-order',
      headers: {},
    });
    const generatedKey = firstConfig.headers['X-Idempotency-Key'];
    expect(generatedKey).toBeTruthy();

    const retryConfig = requestHandler.fulfilled({
      ...firstConfig,
      _retry: true,
    });
    expect(retryConfig.headers['X-Idempotency-Key']).toBe(generatedKey);
  });

  it('cancels open PENDING Razorpay order on checkout dismissal', async () => {
    vi.stubEnv('VITE_PAYMENTS_ENDPOINT', '/v1/payments');

    const postSpy = vi.spyOn(http, 'post').mockImplementation(async (url) => {
      if (url === '/v1/payments/create-order') {
        return {
          data: {
            paymentId: 901,
            receiptNumber: 'ORD-901',
            razorpayOrderId: 'order_901',
            razorpayKeyId: 'rzp_test_1',
            amountInPaise: 500000,
            amount: 5000,
            currency: 'INR',
            status: 'PENDING',
          },
        };
      }
      if (url === '/v1/payments/901/cancel') {
        return { data: { paymentId: 901, status: 'CANCELLED' } };
      }
      return { data: {} };
    });

    const cancelError = new Error('Checkout dismissed');
    cancelError.code = 'CHECKOUT_CANCELLED';
    vi.spyOn(razorpayCheckout, 'openRazorpayCheckout').mockRejectedValueOnce(cancelError);

    render(
      <MemoryRouter>
        <AppProviders queryClient={createTestQueryClient()}>
          <PaymentButton
            open={true}
            invoice={{ id: 44, invoiceNumber: 'INV-44', balanceDue: 5000, currency: 'INR' }}
          />
        </AppProviders>
      </MemoryRouter>
    );

    const payBtn = await screen.findByRole('button', { name: /Proceed to Razorpay Checkout/i });
    fireEvent.click(payBtn);

    await waitFor(() => {
      expect(postSpy).toHaveBeenCalledWith(
        '/v1/payments/create-order',
        expect.objectContaining({ invoiceId: 44, amount: 5000 })
      );
    });

    await waitFor(() => {
      expect(postSpy).toHaveBeenCalledWith('/v1/payments/901/cancel');
    });

    expect(await screen.findByText(/Payment checkout was cancelled/i)).toBeInTheDocument();
  });

  it('polls Stripe status on return when PENDING until delayed webhook transitions to SETTLED', async () => {
    vi.stubEnv('VITE_AUTH_ME_ENDPOINT', '/auth/me');
    vi.stubEnv('VITE_PAYMENTS_ENDPOINT', '/api/v1/payments');
    vi.stubEnv('VITE_CLIENT_QUOTATIONS_ENDPOINT', '/api/client/quotations');
    vi.stubEnv('VITE_CLIENT_CONTRACTS_ENDPOINT', '/api/client/contracts');
    vi.stubEnv('VITE_CLIENT_INVOICES_ENDPOINT', '/api/client/invoices');

    let statusCallCount = 0;
    vi.spyOn(http, 'get').mockImplementation(async (url) => {
      if (url === '/auth/me') {
        return {
          data: {
            user: {
              id: 'u-client-1',
              name: 'Client User',
              email: 'client@acme.test',
              role: ROLES.CLIENT,
            },
          },
        };
      }
      if (url === '/api/v1/payments/777/status') {
        statusCallCount += 1;
        return {
          data: {
            paymentId: 777,
            receiptNumber: 'RCPT-777',
            status: statusCallCount === 1 ? 'PENDING' : 'SETTLED',
          },
        };
      }
      return {
        data: {
          items: [],
          pagination: { page: 1, pageSize: 5, totalItems: 0, totalPages: 1 },
          summary: {},
        },
      };
    });

    renderWithRouter(['/client/billing?tab=invoices&stripe_status=success&paymentId=777']);

    expect(await screen.findByText(/Payment confirmed/i, {}, { timeout: 6000 })).toBeInTheDocument();
    expect(statusCallCount).toBe(2);
  });
});
