package com.friendship.modules.payments.service;

import java.util.Map;

public interface RazorpayService {

    RazorpayOrderResult createOrder(long amountInPaise, String currency, String receipt, Map<String, String> notes);

    RazorpayPaymentSnapshot fetchPayment(String razorpayPaymentId);

    RazorpayRefundResult createRefund(String razorpayPaymentId, long amountInPaise, String reason);

    boolean verifyCheckoutSignature(String razorpayOrderId, String razorpayPaymentId, String razorpaySignature);

    boolean verifyWebhookSignature(String rawPayload, String webhookSignature);

    record RazorpayOrderResult(String razorpayOrderId, long amountInPaise, String currency, String status) {
    }

    record RazorpayPaymentSnapshot(
            String razorpayPaymentId,
            String razorpayOrderId,
            long amountInPaise,
            String currency,
            String status,
            String method,
            String failureReason
    ) {
    }

    record RazorpayRefundResult(String razorpayRefundId, long amountInPaise, String currency, String status) {
    }
}
