package com.friendship.modules.payments.dto;

import java.math.BigDecimal;

public record CreatePaymentResponse(
        Long paymentId,
        String receiptNumber,
        Long invoiceId,
        String invoiceNumber,
        String razorpayOrderId,
        String razorpayKeyId,
        long amountInPaise,
        BigDecimal amount,
        String currency,
        String status,
        String customerName,
        String customerEmail,
        String customerPhone,
        String companyName,
        String description
) {
}
