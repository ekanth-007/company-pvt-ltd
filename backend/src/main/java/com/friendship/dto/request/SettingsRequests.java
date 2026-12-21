package com.friendship.dto.request;

import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import java.util.Map;

public final class SettingsRequests {

    private SettingsRequests() {
    }

    public record OrganizationSettingsUpdateRequest(
            @NotBlank(message = "Company name is required")
            @Size(min = 2, max = 150)
            String companyName,

            @Size(max = 180)
            String legalName,

            @NotBlank(message = "Support email is required")
            @Email(message = "Enter a valid support email address")
            @Size(max = 160)
            String supportEmail,

            @Size(max = 40) String supportPhone,
            @Size(max = 240) String websiteUrl,

            @NotBlank(message = "Default timezone is required")
            @Size(min = 2, max = 64)
            String defaultTimezone,

            @NotBlank(message = "Default currency is required")
            @Size(min = 3, max = 10)
            String defaultCurrency,

            @Size(max = 60) String gstOrTaxId,
            @Size(max = 300) String businessAddress,
            @Size(max = 200) String paymentBeneficiaryName,
            @Size(max = 150) String paymentBankName,
            @Size(max = 80) String paymentAccountNumber,
            @Size(max = 40) String paymentIfscCode,
            @Size(max = 120) String paymentUpiId,
            @Size(max = 1000) String paymentInstructions
    ) {
    }

    public record NotificationSettingsUpdateRequest(
            @NotBlank(message = "Digest frequency is required")
            String digestFrequency,

            @Email(message = "Enter a valid escalation email address")
            @Size(max = 160)
            String escalationEmail,

            Boolean enableEmailNotifications,
            Boolean enableInAppNotifications,
            Boolean notifyOnNewEnquiry,
            Boolean notifyOnQuotationApproval,
            Boolean notifyOnSupportEscalation,
            Boolean notifyOnInvoiceOverdue
    ) {
    }

    public record CmsSettingsUpdateRequest(
            @NotBlank(message = "Site title is required")
            @Size(min = 2, max = 120)
            String siteTitle,

            @Size(max = 300) String metaDescription,
            Boolean announcementBannerEnabled,
            @Size(max = 200) String announcementBannerText,
            Boolean maintenanceMode,
            @Size(max = 40) String basicPlanPrice,
            @Size(max = 40) String standardPlanPrice,
            @Size(max = 40) String premiumPlanPrice,
            @Size(max = 40) String enterprisePlanPrice
    ) {
    }

    public record AdminProfileUpdateRequest(
            @NotBlank(message = "Name is required")
            @Size(min = 2, max = 120)
            String name,

            @Size(max = 40) String phone,
            @Size(max = 100) String jobTitle,
            @Size(max = 100) String department,

            @NotBlank(message = "Timezone is required")
            @Size(min = 2, max = 64)
            String timezone,

            Map<String, Boolean> preferences
    ) {
    }
}
