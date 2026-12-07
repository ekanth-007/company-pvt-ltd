package com.friendship.dto.request;

import jakarta.validation.Valid;
import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotEmpty;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;
import java.time.LocalDate;
import java.util.List;

public record QuotationUpsertRequest(
        @NotBlank(message = "Quotation title is required")
        @Size(min = 2, max = 200)
        String title,

        Long clientId,
        Long organizationId,
        @Size(max = 200) String clientName,

        @Size(max = 150) String contactName,
        @Email(message = "Enter a valid contact email") @Size(max = 255) String contactEmail,
        Long opportunityId,

        @Pattern(regexp = "^$|^[A-Za-z]{3}$", message = "Currency must be a 3-letter code")
        String currency,

        LocalDate issueDate,
        LocalDate validUntil,

        @Size(max = 4000) String terms,
        @Size(max = 2000) String internalNotes,

        @NotEmpty(message = "Add at least one line item before saving the quotation")
        @Valid
        List<QuotationLineItemRequest> items
) {
}
