package com.friendship.dto.response;

import java.math.BigDecimal;
import java.time.Instant;
import java.time.LocalDate;
import java.util.List;

public record QuotationDto(
        Long id,
        String quotationNumber,
        int version,
        String title,
        Long clientId,
        Long organizationId,
        String clientName,
        String organizationName,
        String contactName,
        String contactEmail,
        Long opportunityId,
        String status,
        String currency,
        BigDecimal subtotal,
        BigDecimal discountTotal,
        BigDecimal taxTotal,
        BigDecimal grandTotal,
        BigDecimal balance,
        String paymentStatus,
        LocalDate issueDate,
        LocalDate validUntil,
        String terms,
        String internalNotes,
        Long ownerId,
        String ownerName,
        List<QuotationLineItemDto> items,
        List<QuotationVersionDto> versionHistory,
        String totalsSource,
        Instant sentAt,
        Instant approvedAt,
        Instant createdAt,
        Instant updatedAt
) {
    public record QuotationLineItemDto(
            Long id,
            int sortOrder,
            String itemName,
            String description,
            BigDecimal quantity,
            BigDecimal unitPriceInput,
            BigDecimal unitPrice,
            String rateRef,
            String taxCode,
            String discountCode,
            BigDecimal lineSubtotal,
            BigDecimal lineDiscount,
            BigDecimal lineTax,
            BigDecimal lineTotal
    ) {
    }

    public record QuotationVersionDto(
            Long id,
            int version,
            String status,
            String action,
            String actor,
            Instant timestamp,
            String note,
            BigDecimal grandTotal,
            String currency
    ) {
    }
}
