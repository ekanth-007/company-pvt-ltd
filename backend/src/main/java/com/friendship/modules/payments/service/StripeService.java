package com.friendship.modules.payments.service;

import java.util.Map;

public interface StripeService {

    record StripeCheckoutSessionResult(
            String sessionId,
            String checkoutUrl,
            String paymentIntentId,
            long amountMinor,
            String currency,
            String status
    ) {
    }

    record StripeVerifiedEvent(
            String eventId,
            String eventType,
            String rawPayload
    ) {
    }

    record StripeRefundResult(
            String stripeRefundId,
            long amountMinor,
            String currency,
            String status
    ) {
    }

    StripeCheckoutSessionResult createCheckoutSession(
            long amountMinor,
            String currency,
            String productTitle,
            String customerEmail,
            String clientReferenceId,
            String successUrl,
            String cancelUrl,
            Map<String, String> metadata
    );

    StripeVerifiedEvent verifyAndConstructWebhookEvent(String rawPayload, String signatureHeader);

    StripeRefundResult createRefund(String paymentIntentId, long amountMinor, String reason);
}
