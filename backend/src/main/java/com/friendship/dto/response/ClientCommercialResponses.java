package com.friendship.dto.response;

import java.math.BigDecimal;
import java.time.Instant;
import java.time.LocalDate;
import java.util.List;
import java.util.Map;

public final class ClientCommercialResponses {

    private ClientCommercialResponses() {
    }

    public record ClientDocumentMetaDto(
            String fileName,
            String mimeType,
            String fileSizeLabel,
            String downloadUrl,
            String previewSummary
    ) {
    }

    public record ClientLineItemDto(
            Long id,
            String itemName,
            String description,
            BigDecimal quantity,
            BigDecimal unitPrice,
            String taxCode,
            String discountCode,
            BigDecimal lineSubtotal,
            BigDecimal lineDiscount,
            BigDecimal lineTax,
            BigDecimal lineTotal
    ) {
    }

    public record ClientQuotationViewDto(
            Long id,
            String quotationNumber,
            int version,
            String title,
            String projectName,
            String organizationName,
            String status,
            String currency,
            BigDecimal subtotal,
            BigDecimal discountTotal,
            BigDecimal taxTotal,
            BigDecimal grandTotal,
            String paymentStatus,
            LocalDate issueDate,
            LocalDate validUntil,
            String terms,
            String totalsSource,
            List<ClientLineItemDto> items,
            ClientDocumentMetaDto document,
            Map<String, Boolean> capabilities
    ) {
    }

    public record ClientContractViewDto(
            Long id,
            String contractNumber,
            String title,
            String contractType,
            String projectName,
            String organizationName,
            String status,
            String paymentStatus,
            String currency,
            BigDecimal contractValue,
            BigDecimal billedAmount,
            BigDecimal remainingAmount,
            LocalDate startDate,
            LocalDate endDate,
            String renewalPolicy,
            String clientVisibleSummary,
            String totalsSource,
            ClientDocumentMetaDto document,
            Map<String, Boolean> capabilities
    ) {
    }

    public record ClientPaymentRecordDto(
            Long id,
            String receiptNumber,
            Instant paidAt,
            BigDecimal amount,
            String currency,
            String methodLabel,
            String status,
            String referenceNumber,
            String notes,
            String gatewayProvider,
            String razorpayOrderId,
            String razorpayPaymentId,
            BigDecimal refundedAmount,
            boolean signatureVerified,
            Long projectId,
            String projectCode,
            String projectName,
            String invoiceNumber
    ) {
        public static ClientPaymentRecordDto fromEntity(com.friendship.entity.Payment p) {
            return new ClientPaymentRecordDto(
                    p.getId(),
                    p.getReceiptNumber(),
                    p.getPaidAt(),
                    p.getAmount(),
                    p.getCurrency(),
                    p.getMethodLabel(),
                    p.getStatus(),
                    p.getReferenceNumber(),
                    p.getNotes(),
                    p.getGatewayProvider(),
                    p.getRazorpayOrderId(),
                    p.getRazorpayPaymentId(),
                    p.getRefundedAmount() != null ? p.getRefundedAmount() : BigDecimal.ZERO,
                    p.isSignatureVerified(),
                    p.getProject() != null ? p.getProject().getId() : null,
                    p.getProject() != null ? p.getProject().getCode() : null,
                    p.getProject() != null ? p.getProject().getName() : null,
                    p.getInvoice() != null ? p.getInvoice().getInvoiceNumber() : null
            );
        }
    }

    public record ClientProjectPaymentBalanceDto(
            Long projectId,
            String projectCode,
            String projectName,
            String organizationName,
            String status,
            String currency,
            BigDecimal budgetAmount,
            BigDecimal advancePaidAmount,
            BigDecimal invoicePaidAmount,
            BigDecimal paidAmount,
            BigDecimal remainingAmount,
            BigDecimal pendingVerificationAmount,
            String actionUrl
    ) {
    }

    public record ClientInvoiceViewDto(
            Long id,
            String invoiceNumber,
            String title,
            String projectName,
            String contractNumber,
            LocalDate issueDate,
            LocalDate dueDate,
            String currency,
            BigDecimal subtotal,
            BigDecimal discountTotal,
            BigDecimal taxTotal,
            BigDecimal grandTotal,
            BigDecimal paidAmount,
            BigDecimal balanceDue,
            String paymentStatus,
            String totalsSource,
            List<ClientLineItemDto> items,
            List<ClientPaymentRecordDto> paymentRecords,
            ClientDocumentMetaDto document,
            Map<String, Boolean> capabilities
    ) {
    }

    public record ClientApprovalDto(
            Long id,
            String referenceCode,
            String title,
            String category,
            Long projectId,
            String projectName,
            Long milestoneId,
            String milestoneTitle,
            String summary,
            List<String> deliverables,
            String status,
            Instant requestedAt,
            LocalDate dueDate,
            Instant decidedAt,
            String decidedBy,
            String clientComment,
            boolean serverConfirmed,
            Map<String, Boolean> capabilities
    ) {
    }
}
