package com.friendship.dto.response;

import java.math.BigDecimal;
import java.time.Instant;
import java.time.LocalDate;
import java.util.List;

public record ClientDto(
        Long id,
        String clientCode,
        String name,
        String industry,
        String status,
        String website,
        String location,
        Long accountOwnerId,
        String accountOwner,
        String billingEmail,
        String taxId,
        String notes,
        String currency,
        int activeContractsCount,
        BigDecimal totalContractValue,
        BigDecimal billedTotal,
        BigDecimal outstandingBalance,
        String paymentStatus,
        List<LinkedQuotationDto> linkedQuotations,
        List<ClientContactDto> contacts,
        List<ContractDto> contracts,
        ClientRelationshipSummaryDto relationshipSummary,
        Instant createdAt,
        Instant updatedAt
) {
    public record LinkedQuotationDto(
            Long id,
            String quotationNumber,
            String title,
            String status,
            BigDecimal grandTotal,
            String currency,
            LocalDate validUntil
    ) {
    }
}
