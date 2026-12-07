package com.friendship.dto.request;

import com.friendship.enums.OpportunityStage;
import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;
import java.math.BigDecimal;
import java.time.LocalDate;

public record OpportunityUpsertRequest(
        @NotBlank(message = "Opportunity title is required")
        @Size(min = 2, max = 200)
        String title,

        Long organizationId,
        @Size(max = 200) String organizationName,

        Long contactId,
        @Size(max = 150) String contactName,

        Long leadId,
        Long ownerId,
        @Size(max = 120) String ownerName,

        OpportunityStage stage,

        @DecimalMin(value = "0.00", message = "Value must be a non-negative number")
        BigDecimal value,

        @DecimalMin(value = "0.00", message = "Amount must be a non-negative number")
        BigDecimal amount,

        @Pattern(regexp = "^[A-Za-z]{3}$", message = "Currency must be a valid 3-letter code")
        String currency,

        LocalDate expectedCloseDate,

        @Size(max = 150)
        String serviceInterest,

        @Size(max = 2000)
        String notes
) {
}
