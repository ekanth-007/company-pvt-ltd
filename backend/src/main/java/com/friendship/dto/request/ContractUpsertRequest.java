package com.friendship.dto.request;

import com.friendship.enums.ContractStatus;
import com.friendship.enums.PaymentStatus;
import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;
import java.math.BigDecimal;
import java.time.LocalDate;

public record ContractUpsertRequest(
        Long clientId,
        Long organizationId,

        @NotBlank(message = "Contract title is required")
        @Size(min = 2, max = 200)
        String title,

        @NotBlank(message = "Contract type is required")
        @Size(min = 2, max = 60)
        String contractType,

        ContractStatus status,
        PaymentStatus paymentStatus,

        @Pattern(regexp = "^$|^[A-Za-z]{3}$", message = "Currency must be a 3-letter code")
        String currency,

        @DecimalMin(value = "0.00", message = "Contract value must be non-negative")
        BigDecimal contractValue,

        @DecimalMin(value = "0.00", message = "Billed amount must be non-negative")
        BigDecimal billedAmount,

        LocalDate startDate,
        LocalDate endDate,
        @Size(max = 120) String renewalPolicy,
        @Size(max = 4000) String clientVisibleSummary,
        @Size(max = 4000) String internalNotes,
        @Size(max = 255) String fileName,
        @Size(max = 500) String storageKey,
        @Size(max = 120) String mimeType,
        Long fileSizeBytes
) {
}
