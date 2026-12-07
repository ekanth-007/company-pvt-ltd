package com.friendship.modules.payments.dto;

import java.math.BigDecimal;
import java.time.Instant;

public record PaymentRefundDto(
        Long id,
        String razorpayRefundId,
        String stripeRefundId,
        BigDecimal amount,
        Long amountInPaise,
        String currency,
        String status,
        String reason,
        Long initiatedByUserId,
        Instant createdAt
) {
}
