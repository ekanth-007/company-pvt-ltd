package com.friendship.modules.payments.service;

import com.friendship.exception.BusinessRuleException;
import com.friendship.exception.ForbiddenException;
import com.friendship.modules.payments.config.StripeProperties;
import com.stripe.exception.SignatureVerificationException;
import com.stripe.exception.StripeException;
import com.stripe.model.Event;
import com.stripe.model.Refund;
import com.stripe.model.checkout.Session;
import com.stripe.net.RequestOptions;
import com.stripe.net.Webhook;
import com.stripe.param.RefundCreateParams;
import com.stripe.param.checkout.SessionCreateParams;
import java.util.Locale;
import java.util.Map;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;

@Slf4j
@Service
@RequiredArgsConstructor
public class StripeServiceImpl implements StripeService {

    private final StripeProperties properties;

    @Override
    public StripeCheckoutSessionResult createCheckoutSession(
            long amountMinor,
            String currency,
            String productTitle,
            String customerEmail,
            String clientReferenceId,
            String successUrl,
            String cancelUrl,
            Map<String, String> metadata
    ) {
        String contextKey = PaymentGatewayContext.getIdempotencyKey();
        String stripeIdempotencyKey = (contextKey != null && !contextKey.isBlank())
                ? "chk_" + contextKey.trim()
                : (clientReferenceId != null && !clientReferenceId.isBlank()
                        ? "chk_ref_" + clientReferenceId.trim()
                        : null);
        RequestOptions options = requireRequestOptions(stripeIdempotencyKey);
        try {
            SessionCreateParams.LineItem.PriceData.ProductData productData =
                    SessionCreateParams.LineItem.PriceData.ProductData.builder()
                            .setName(productTitle)
                            .build();

            SessionCreateParams.LineItem.PriceData priceData =
                    SessionCreateParams.LineItem.PriceData.builder()
                            .setCurrency(currency.toLowerCase(Locale.ROOT))
                            .setUnitAmount(amountMinor)
                            .setProductData(productData)
                            .build();

            SessionCreateParams.LineItem lineItem =
                    SessionCreateParams.LineItem.builder()
                            .setQuantity(1L)
                            .setPriceData(priceData)
                            .build();

            SessionCreateParams.Builder builder = SessionCreateParams.builder()
                    .setMode(SessionCreateParams.Mode.PAYMENT)
                    .setSuccessUrl(successUrl)
                    .setCancelUrl(cancelUrl)
                    .addLineItem(lineItem);

            if (clientReferenceId != null && !clientReferenceId.isBlank()) {
                builder.setClientReferenceId(clientReferenceId);
            }
            if (customerEmail != null && !customerEmail.isBlank()) {
                builder.setCustomerEmail(customerEmail.trim());
            }
            if (metadata != null && !metadata.isEmpty()) {
                builder.putAllMetadata(metadata);
                builder.setPaymentIntentData(
                        SessionCreateParams.PaymentIntentData.builder()
                                .putAllMetadata(metadata)
                                .build()
                );
            }

            Session session = Session.create(builder.build(), options);
            return new StripeCheckoutSessionResult(
                    session.getId(),
                    session.getUrl(),
                    session.getPaymentIntent(),
                    session.getAmountTotal() != null ? session.getAmountTotal() : amountMinor,
                    currency.toUpperCase(Locale.ROOT),
                    session.getStatus() != null ? session.getStatus() : "open"
            );
        } catch (StripeException ex) {
            log.error("Stripe createCheckoutSession failed: {}", ex.getMessage());
            throw new BusinessRuleException(
                    "STRIPE_SESSION_FAILED",
                    "Unable to initialize Stripe Checkout session. Please try again."
            );
        }
    }

    @Override
    public StripeVerifiedEvent verifyAndConstructWebhookEvent(String rawPayload, String signatureHeader) {
        if (!properties.isWebhookConfigured()) {
            throw new ForbiddenException("Stripe webhook secret is not configured.");
        }
        if (rawPayload == null || rawPayload.isBlank() || signatureHeader == null || signatureHeader.isBlank()) {
            throw new ForbiddenException("Missing Stripe webhook signature or payload.");
        }
        try {
            Event event = Webhook.constructEvent(rawPayload, signatureHeader, properties.getWebhookSecret());
            return new StripeVerifiedEvent(event.getId(), event.getType(), rawPayload);
        } catch (SignatureVerificationException ex) {
            log.warn("Rejected Stripe webhook due to invalid signature.");
            throw new ForbiddenException("Invalid Stripe webhook signature.");
        } catch (Exception ex) {
            log.warn("Rejected malformed Stripe webhook payload.");
            throw new BusinessRuleException("INVALID_WEBHOOK_PAYLOAD", "Malformed Stripe webhook payload.");
        }
    }

    @Override
    public StripeRefundResult createRefund(String paymentIntentId, long amountMinor, String reason) {
        String contextKey = PaymentGatewayContext.getIdempotencyKey();
        String stripeIdempotencyKey = (contextKey != null && !contextKey.isBlank())
                ? "ref_" + contextKey.trim()
                : "ref_" + paymentIntentId + "_" + amountMinor;
        RequestOptions options = requireRequestOptions(stripeIdempotencyKey);
        try {
            RefundCreateParams.Builder builder = RefundCreateParams.builder()
                    .setPaymentIntent(paymentIntentId)
                    .setAmount(amountMinor);
            if (reason != null && !reason.isBlank()) {
                builder.putMetadata("reason", reason.trim());
            }
            Refund refund = Refund.create(builder.build(), options);
            return new StripeRefundResult(
                    refund.getId(),
                    refund.getAmount() != null ? refund.getAmount() : amountMinor,
                    refund.getCurrency() != null ? refund.getCurrency().toUpperCase(Locale.ROOT) : "INR",
                    refund.getStatus() != null ? refund.getStatus() : "succeeded"
            );
        } catch (StripeException ex) {
            log.error("Stripe createRefund failed for pi={}: {}", paymentIntentId, ex.getMessage());
            throw new BusinessRuleException(
                    "STRIPE_REFUND_FAILED",
                    "Unable to process Stripe refund at the gateway. Please verify transaction status and retry."
            );
        }
    }

    private RequestOptions requireRequestOptions(String idempotencyKey) {
        if (!properties.isConfigured()) {
            throw new BusinessRuleException(
                    "STRIPE_NOT_CONFIGURED",
                    "Stripe payment gateway credentials are not configured on the server."
            );
        }
        RequestOptions.RequestOptionsBuilder builder = RequestOptions.builder()
                .setApiKey(properties.getSecretKey().trim())
                .setConnectTimeout(10_000)
                .setReadTimeout(15_000);
        if (idempotencyKey != null && !idempotencyKey.isBlank()) {
            builder.setIdempotencyKey(idempotencyKey.length() > 250 ? idempotencyKey.substring(0, 250) : idempotencyKey);
        }
        return builder.build();
    }
}
