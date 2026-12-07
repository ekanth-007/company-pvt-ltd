package com.friendship.modules.payments.dto;

import java.math.BigDecimal;

public record CreateStripeCheckoutResponse(
        Long paymentId,
        String receiptNumber,
        Long invoiceId,
        String invoiceNumber,
        String sessionId,
        String checkoutUrl,
        String publishableKey,
        long amountMinor,
        BigDecimal amount,
        String currency,
        String status
) {
}
