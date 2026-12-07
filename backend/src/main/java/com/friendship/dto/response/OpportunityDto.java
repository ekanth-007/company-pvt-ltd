package com.friendship.dto.response;

import java.math.BigDecimal;
import java.time.Instant;
import java.time.LocalDate;
import java.util.List;

public record OpportunityDto(
        Long id,
        String title,
        Long organizationId,
        String organizationName,
        Long contactId,
        String contactName,
        String contactEmail,
        Long leadId,
        Long ownerId,
        String ownerName,
        String stage,
        BigDecimal value,
        BigDecimal amount,
        String currency,
        LocalDate expectedCloseDate,
        String serviceInterest,
        String notes,
        List<StageHistoryDto> stageHistory,
        Instant createdAt,
        Instant updatedAt
) {
    public record StageHistoryDto(
            Long id,
            String stage,
            String note,
            String changedBy,
            Instant changedAt
    ) {
    }
}
