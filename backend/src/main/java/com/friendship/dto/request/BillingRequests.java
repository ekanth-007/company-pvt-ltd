package com.friendship.dto.request;

import com.friendship.enums.PaymentStatus;
import jakarta.validation.Valid;
import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import java.math.BigDecimal;
import java.time.Instant;
import java.time.LocalDate;
import java.util.List;

public final class BillingRequests {

    private BillingRequests() {
    }

    public record InvoiceCreateRequest(
            @NotBlank(message = "Invoice title is required")
            @Size(min = 2, max = 200)
            String title,

            Long organizationId,
            Long clientId,
            @Size(max = 200) String clientName,
            Long projectId,
            Long contractId,
            Long quotationId,
            LocalDate issueDate,
            LocalDate dueDate,
            @Size(min = 3, max = 3) String currency,
            PaymentStatus paymentStatus,
            @Size(max = 1000) String billingAddress,
            @Size(max = 2000) String notes,
            @Valid List<QuotationLineItemRequest> items
    ) {
    }

    public record InvoiceStatusPatchRequest(
            @NotNull(message = "Payment status is required")
            PaymentStatus status
    ) {
    }

    public record PaymentRecordRequest(
            Long invoiceId,

            @NotNull(message = "Payment amount is required")
            @DecimalMin(value = "0.01", message = "Payment amount must be greater than zero")
            BigDecimal amount,

            @NotBlank(message = "Payment method is required")
            @Size(max = 80)
            String paymentMethodLabel,

            @NotBlank(message = "Payment reference number is required")
            @Size(max = 100)
            String referenceNumber,

            Instant paidAt,

            @Size(max = 1000)
            String notes
    ) {
    }

    public record ClientPaymentSubmissionRequest(
            @NotNull(message = "Payment amount is required")
            @DecimalMin(value = "0.01", message = "Payment amount must be greater than zero")
            BigDecimal amount,

            @NotBlank(message = "Payment method is required")
            @Size(max = 80)
            String paymentMethodLabel,

            @NotBlank(message = "Transaction reference / UTR number is required")
            @Size(max = 100)
            String referenceNumber,

            @Size(max = 1000)
            String notes,

            Long projectId
    ) {
    }

    public record PaymentVerificationRequest(
            @NotBlank(message = "Verification action is required")
            String action,

            @Size(max = 1000)
            String notes
    ) {
    }
}
