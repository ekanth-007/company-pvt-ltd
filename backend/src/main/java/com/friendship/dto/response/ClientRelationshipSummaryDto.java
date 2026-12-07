package com.friendship.dto.response;

import java.math.BigDecimal;

public record ClientRelationshipSummaryDto(
        int activeContractsCount,
        int totalContractsCount,
        BigDecimal totalContractValue,
        BigDecimal billedTotal,
        BigDecimal outstandingBalance,
        String paymentStatus,
        String currency,
        int contactsCount,
        String primaryContactName,
        String primaryContactEmail,
        int openQuotationsCount,
        int activeProjectsCount
) {
}
