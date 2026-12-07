package com.friendship.modules.payments.dto;

import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.Size;
import java.math.BigDecimal;

public record RefundPaymentRequest(
        @DecimalMin(value = "0.01", message = "Refund amount must be greater than zero")
        BigDecimal amount,

        @Size(max = 500, message = "Refund reason must be 500 characters or fewer")
        String reason
) {
}
