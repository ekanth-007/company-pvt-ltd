package com.friendship.dto.response;

import com.friendship.dto.response.ClientCommercialResponses.ClientDocumentMetaDto;
import com.friendship.dto.response.ClientCommercialResponses.ClientLineItemDto;
import java.math.BigDecimal;
import java.time.Instant;
import java.time.LocalDate;
import java.util.List;
import java.util.Map;

public final class BillingResponses {

    private BillingResponses() {
    }

    public record PaymentDto(
            Long id,
            String receiptNumber,
            String referenceNumber,
            Long invoiceId,
            String invoiceNumber,
            Long organizationId,
            String clientName,
            String projectName,
            Instant paidAt,
            BigDecimal amount,
            String currency,
            String paymentMethodLabel,
            String status,
            Instant receiptIssuedAt,
            String receiptIssuedBy,
            String receiptFileName,
            String notes,
            String gatewayProvider,
            String razorpayOrderId,
            String razorpayPaymentId,
            String stripeCheckoutSessionId,
            String stripePaymentIntentId,
            BigDecimal refundedAmount,
            boolean signatureVerified,
            String failureReason,
            String totalsSource,
            Map<String, Boolean> capabilities
    ) {
    }

    public record InvoiceDto(
            Long id,
            String invoiceNumber,
            String title,
            Long organizationId,
            String clientName,
            Long projectId,
            String projectName,
            Long contractId,
            String contractNumber,
            Long quotationId,
            String quotationNumber,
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
            String billingAddress,
            String notes,
            String totalsSource,
            List<ClientLineItemDto> items,
            List<PaymentDto> paymentRecords,
            ClientDocumentMetaDto document,
            Map<String, Boolean> capabilities
    ) {
    }

    public record BillingSummaryDto(
            String currency,
            BigDecimal totalInvoiced,
            BigDecimal totalPaid,
            BigDecimal outstandingBalance,
            long overdueCount,
            BigDecimal totalRefunded,
            long successfulCount,
            long failedCount,
            long pendingCount,
            String totalsSource
    ) {
    }

    public record InvoiceListResponse(
            List<InvoiceDto> items,
            BillingSummaryDto summary,
            int page,
            int pageSize,
            long totalItems,
            int totalPages
    ) {
    }

    public record PaymentListResponse(
            List<PaymentDto> items,
            BillingSummaryDto summary,
            int page,
            int pageSize,
            long totalItems,
            int totalPages
    ) {
    }
}
