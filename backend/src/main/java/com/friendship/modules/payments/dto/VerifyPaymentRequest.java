package com.friendship.modules.payments.dto;

import com.fasterxml.jackson.annotation.JsonAlias;
import jakarta.validation.constraints.NotBlank;

public record VerifyPaymentRequest(
        @JsonAlias("razorpay_order_id")
        @NotBlank(message = "razorpay_order_id is required")
        String razorpayOrderId,

        @JsonAlias("razorpay_payment_id")
        @NotBlank(message = "razorpay_payment_id is required")
        String razorpayPaymentId,

        @JsonAlias("razorpay_signature")
        @NotBlank(message = "razorpay_signature is required")
        String razorpaySignature
) {
}
