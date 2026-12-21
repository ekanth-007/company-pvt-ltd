package com.friendship.modules.payments.service;

/**
 * Thread-scoped holder carrying deterministic gateway Idempotency-Keys into gateway adapters
 * without altering existing external service interface contracts.
 */
public final class PaymentGatewayContext {

    private static final ThreadLocal<String> IDEMPOTENCY_KEY = new ThreadLocal<>();

    private PaymentGatewayContext() {
    }

    public static void setIdempotencyKey(String key) {
        if (key == null || key.isBlank()) {
            IDEMPOTENCY_KEY.remove();
        } else {
            IDEMPOTENCY_KEY.set(key.trim());
        }
    }

    public static String getIdempotencyKey() {
        return IDEMPOTENCY_KEY.get();
    }

    public static void clear() {
        IDEMPOTENCY_KEY.remove();
    }
}
