package com.friendship.dto.response;

import java.math.BigDecimal;
import java.time.Instant;
import java.time.LocalDate;
import java.util.List;

public record ProjectDto(
        Long id,
        String code,
        String name,
        Long clientId,
        Long organizationId,
        String clientName,
        String status,
        Long ownerId,
        String ownerName,
        LocalDate startDate,
        LocalDate targetEndDate,
        int progressPercent,
        String summary,
        String internalNotes,
        BigDecimal budgetAmount,
        String currency,
        BigDecimal advancePaidAmount,
        BigDecimal invoicePaidAmount,
        BigDecimal paidAmount,
        BigDecimal remainingAmount,
        BigDecimal pendingVerificationAmount,
        String requirementsText,
        Long projectRequestId,
        Instant completedAt,
        Long verifiedById,
        String verifiedByName,
        Instant clientConfirmedAt,
        String clientConfirmedByName,
        List<ProjectMemberDto> team,
        Instant createdAt,
        Instant updatedAt
) {
    public record ProjectMemberDto(
            Long id,
            Long userId,
            String name,
            String role
    ) {
    }
}
