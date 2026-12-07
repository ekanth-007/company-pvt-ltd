package com.friendship.modules.payments.dto;

import java.math.BigDecimal;

public record AdminPaymentsSummaryDto(
        String currency,
        BigDecimal totalCollected,
        long successfulCount,
        long failedCount,
        long pendingCount,
        BigDecimal totalRefunded
) {
}
