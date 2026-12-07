package com.friendship.dto.response;

import java.math.BigDecimal;
import java.time.Instant;
import java.time.LocalDate;
import java.util.Map;

public record ContractDto(
        Long id,
        Long clientId,
        Long organizationId,
        String clientName,
        String contractNumber,
        String title,
        String contractType,
        String status,
        String paymentStatus,
        String currency,
        BigDecimal contractValue,
        BigDecimal billedTotal,
        BigDecimal billedAmount,
        BigDecimal outstandingBalance,
        BigDecimal remainingAmount,
        LocalDate effectiveDate,
        LocalDate expiryDate,
        LocalDate startDate,
        LocalDate endDate,
        String renewalPolicy,
        String clientVisibleSummary,
        String internalNotes,
        ContractDocumentDto document,
        Map<String, Boolean> capabilities,
        Instant createdAt,
        Instant updatedAt
) {
    public record ContractDocumentDto(
            String fileName,
            String mimeType,
            Long fileSizeBytes,
            String fileSizeLabel,
            String downloadUrl,
            String previewContentSummary,
            Instant uploadedAt
    ) {
    }
}
