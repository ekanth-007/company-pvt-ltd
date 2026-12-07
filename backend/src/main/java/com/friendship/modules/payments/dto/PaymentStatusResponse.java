package com.friendship.modules.payments.dto;

import java.math.BigDecimal;
import java.time.Instant;
import java.util.List;
import java.util.Map;

public record PaymentStatusResponse(
        Long paymentId,
        String receiptNumber,
        String referenceNumber,
        Long invoiceId,
        String invoiceNumber,
        Long organizationId,
        String clientName,
        BigDecimal amount,
        Long amountInPaise,
        BigDecimal refundedAmount,
        String currency,
        String status,
        String methodLabel,
        String gatewayProvider,
        String razorpayOrderId,
        String razorpayPaymentId,
        String stripeCheckoutSessionId,
        String stripePaymentIntentId,
        boolean signatureVerified,
        String failureReason,
        Instant transactionDate,
        Instant updatedAt,
        List<PaymentRefundDto> refunds,
        Map<String, Boolean> capabilities
) {
}
