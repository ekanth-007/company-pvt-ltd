package com.friendship.modules.payments.dto;

import com.friendship.dto.response.BillingResponses.PaymentDto;
import java.util.List;

public record AdminPaymentsDashboardResponse(
        AdminPaymentsSummaryDto summary,
        List<PaymentDto> items,
        int page,
        int pageSize,
        long totalItems,
        int totalPages
) {
}
