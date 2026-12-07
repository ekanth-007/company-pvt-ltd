package com.friendship.dto.response;

import java.time.Instant;
import java.util.List;
import java.util.Map;

public final class SettingsResponses {

    private SettingsResponses() {
    }

    public record OrganizationSettingsDto(
            String companyName,
            String legalName,
            String supportEmail,
            String supportPhone,
            String websiteUrl,
            String defaultTimezone,
            String defaultCurrency,
            String gstOrTaxId,
            String businessAddress,
            String paymentBeneficiaryName,
            String paymentBankName,
            String paymentAccountNumber,
            String paymentIfscCode,
            String paymentUpiId,
            String paymentInstructions,
            Instant updatedAt
    ) {
    }

    public record CompanyPaymentDetailsDto(
            String companyName,
            String beneficiaryName,
            String bankName,
            String accountNumber,
            String ifscCode,
            String upiId,
            String instructions,
            String supportEmail,
            String supportPhone
    ) {
    }

    public record NotificationSettingsDto(
            String digestFrequency,
            String escalationEmail,
            boolean enableEmailNotifications,
            boolean enableInAppNotifications,
            boolean notifyOnNewEnquiry,
            boolean notifyOnQuotationApproval,
            boolean notifyOnSupportEscalation,
            boolean notifyOnInvoiceOverdue,
            Instant updatedAt
    ) {
    }

    public record CmsSettingsDto(
            String siteTitle,
            String metaDescription,
            boolean announcementBannerEnabled,
            String announcementBannerText,
            boolean maintenanceMode,
            String basicPlanPrice,
            String standardPlanPrice,
            String premiumPlanPrice,
            String enterprisePlanPrice,
            Instant updatedAt
    ) {
    }

    public record WebsitePlanPricesDto(
            String basicPlanPrice,
            String standardPlanPrice,
            String premiumPlanPrice,
            String enterprisePlanPrice,
            Instant updatedAt
    ) {
    }

    public record AdminProfileDto(
            Long id,
            String name,
            String email,
            String role,
            List<String> permissionsSummary,
            String phone,
            String jobTitle,
            String department,
            String timezone,
            Instant lastSignInAt,
            Instant updatedAt,
            Map<String, Boolean> preferences,
            Map<String, Boolean> capabilities
    ) {
    }
}
