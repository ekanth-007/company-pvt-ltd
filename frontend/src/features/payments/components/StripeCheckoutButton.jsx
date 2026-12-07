import { PaymentButton } from '@/features/payments/components/PaymentButton';

/**
 * Convenience trigger opening the payment dialog preselected to Stripe-hosted Checkout.
 */
export function StripeCheckoutButton(props) {
  return <PaymentButton defaultGateway="STRIPE" {...props} />;
}
