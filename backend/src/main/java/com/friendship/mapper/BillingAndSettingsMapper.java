package com.friendship.mapper;

import com.friendship.dto.response.BillingResponses.InvoiceDto;
import com.friendship.dto.response.BillingResponses.PaymentDto;
import com.friendship.dto.response.ClientCommercialResponses.ClientDocumentMetaDto;
import com.friendship.dto.response.ClientCommercialResponses.ClientLineItemDto;
import com.friendship.dto.response.SettingsResponses.CmsSettingsDto;
import com.friendship.dto.response.SettingsResponses.CompanyPaymentDetailsDto;
import com.friendship.dto.response.SettingsResponses.NotificationSettingsDto;
import com.friendship.dto.response.SettingsResponses.OrganizationSettingsDto;
import com.friendship.dto.response.SettingsResponses.WebsitePlanPricesDto;
import com.friendship.entity.CmsSetting;
import com.friendship.entity.Invoice;
import com.friendship.entity.InvoiceItem;
import com.friendship.entity.NotificationSetting;
import com.friendship.entity.OrganizationSetting;
import com.friendship.entity.Payment;
import com.friendship.enums.PaymentStatus;
import java.math.BigDecimal;
import java.util.List;
import java.util.Map;
import org.springframework.stereotype.Component;

@Component
public class BillingAndSettingsMapper {

    public PaymentDto toPaymentDto(Payment p) {
        String status = p.getStatus() != null ? p.getStatus().toUpperCase() : "PENDING";
        boolean settled = "SETTLED".equals(status) || "RECONCILED".equals(status);
        boolean partiallyRefunded = "PARTIALLY_REFUNDED".equals(status);
        boolean pendingVerification = "PENDING_VERIFICATION".equals(status);
        BigDecimal refunded = p.getRefundedAmount() != null ? p.getRefundedAmount() : BigDecimal.ZERO;
        BigDecimal remainingRefundable = p.getAmount() != null ? p.getAmount().subtract(refunded) : BigDecimal.ZERO;
        boolean isRazorpayRefundable = "RAZORPAY".equalsIgnoreCase(p.getGatewayProvider())
                && p.getRazorpayPaymentId() != null
                && !p.getRazorpayPaymentId().isBlank();
        boolean isStripeRefundable = "STRIPE".equalsIgnoreCase(p.getGatewayProvider())
                && p.getStripePaymentIntentId() != null
                && !p.getStripePaymentIntentId().isBlank();
        boolean canRefund = (isRazorpayRefundable || isStripeRefundable)
                && (settled || partiallyRefunded)
                && remainingRefundable.compareTo(BigDecimal.ZERO) > 0;
        boolean receiptAvailable = settled || partiallyRefunded || "REFUNDED".equals(status);
        return new PaymentDto(
                p.getId(),
                p.getReceiptNumber(),
                p.getReferenceNumber(),
                p.getInvoice() != null ? p.getInvoice().getId() : null,
                p.getInvoice() != null ? p.getInvoice().getInvoiceNumber() : "Direct / Advance Payment",
                p.getOrganization().getId(),
                p.getOrganization().getName(),
                (p.getInvoice() != null && p.getInvoice().getProject() != null)
                        ? p.getInvoice().getProject().getName()
                        : "",
                p.getPaidAt(),
                p.getAmount(),
                p.getCurrency(),
                p.getMethodLabel(),
                p.getStatus(),
                p.getReceiptIssuedAt(),
                p.getReceiptIssuedBy(),
                receiptAvailable ? p.getReceiptNumber() + ".pdf" : "",
                p.getNotes(),
                p.getGatewayProvider(),
                p.getRazorpayOrderId(),
                p.getRazorpayPaymentId(),
                p.getStripeCheckoutSessionId(),
                p.getStripePaymentIntentId(),
                refunded,
                p.isSignatureVerified(),
                p.getFailureReason(),
                "Backend authoritative",
                Map.of(
                        "canDownloadReceipt", receiptAvailable,
                        "canPrintReceipt", receiptAvailable,
                        "canVerify", pendingVerification,
                        "canRefund", canRefund
                )
        );
    }

    public InvoiceDto toInvoiceDto(Invoice inv, List<InvoiceItem> items, List<Payment> payments) {
        List<ClientLineItemDto> lineItems = items.stream()
                .map(i -> new ClientLineItemDto(
                        i.getId(),
                        i.getItemName(),
                        i.getDescription(),
                        i.getQuantity(),
                        i.getUnitPrice(),
                        i.getTaxCode(),
                        i.getDiscountCode(),
                        i.getLineSubtotal(),
                        i.getLineDiscount(),
                        i.getLineTax(),
                        i.getLineTotal()
                ))
                .toList();

        List<PaymentDto> paymentDtos = payments.stream()
                .map(this::toPaymentDto)
                .toList();

        ClientDocumentMetaDto doc = new ClientDocumentMetaDto(
                inv.getInvoiceNumber() + ".pdf",
                "application/pdf",
                "",
                null,
                inv.getTitle()
        );

        boolean canRecordPayment = inv.getPaymentStatus() != PaymentStatus.DRAFT
                && inv.getPaymentStatus() != PaymentStatus.VOID
                && inv.getPaymentStatus() != PaymentStatus.CANCELLED
                && inv.getPaymentStatus() != PaymentStatus.PAID
                && inv.getBalanceDue() != null
                && inv.getBalanceDue().compareTo(BigDecimal.ZERO) > 0;
        return new InvoiceDto(
                inv.getId(),
                inv.getInvoiceNumber(),
                inv.getTitle(),
                inv.getOrganization().getId(),
                inv.getOrganization().getName(),
                inv.getProject() != null ? inv.getProject().getId() : null,
                inv.getProject() != null ? inv.getProject().getName() : "",
                inv.getContract() != null ? inv.getContract().getId() : null,
                inv.getContract() != null ? inv.getContract().getContractNumber() : "",
                inv.getQuotation() != null ? inv.getQuotation().getId() : null,
                inv.getQuotation() != null ? inv.getQuotation().getQuotationNumber() : "",
                inv.getIssueDate(),
                inv.getDueDate(),
                inv.getCurrency(),
                inv.getSubtotal(),
                inv.getDiscountTotal(),
                inv.getTaxTotal(),
                inv.getGrandTotal(),
                inv.getPaidAmount(),
                inv.getBalanceDue(),
                inv.getPaymentStatus().name(),
                inv.getBillingAddress(),
                inv.getNotes(),
                "Backend authoritative",
                lineItems,
                paymentDtos,
                doc,
                Map.of(
                        "canPreview", true,
                        "canDownload", false,
                        "canPrint", true,
                        "canRecordPayment", canRecordPayment
                )
        );
    }

    public OrganizationSettingsDto toOrganizationSettingsDto(OrganizationSetting s) {
        return new OrganizationSettingsDto(
                s.getCompanyName(),
                s.getLegalName(),
                s.getSupportEmail(),
                s.getSupportPhone(),
                s.getWebsiteUrl(),
                s.getDefaultTimezone(),
                s.getDefaultCurrency(),
                s.getGstOrTaxId(),
                s.getBusinessAddress(),
                s.getPaymentBeneficiaryName(),
                s.getPaymentBankName(),
                s.getPaymentAccountNumber(),
                s.getPaymentIfscCode(),
                s.getPaymentUpiId(),
                s.getPaymentInstructions(),
                s.getUpdatedAt()
        );
    }

    public CompanyPaymentDetailsDto toCompanyPaymentDetailsDto(OrganizationSetting s) {
        String beneficiary = s.getPaymentBeneficiaryName() != null && !s.getPaymentBeneficiaryName().isBlank()
                ? s.getPaymentBeneficiaryName()
                : s.getLegalName();
        return new CompanyPaymentDetailsDto(
                s.getCompanyName(),
                beneficiary,
                s.getPaymentBankName(),
                s.getPaymentAccountNumber(),
                s.getPaymentIfscCode(),
                s.getPaymentUpiId(),
                s.getPaymentInstructions(),
                s.getSupportEmail(),
                s.getSupportPhone()
        );
    }

    public NotificationSettingsDto toNotificationSettingsDto(NotificationSetting s) {
        return new NotificationSettingsDto(
                s.getDigestFrequency(),
                s.getEscalationEmail(),
                s.isEnableEmailNotifications(),
                s.isEnableInAppNotifications(),
                s.isNotifyOnNewEnquiry(),
                s.isNotifyOnQuotationApproval(),
                s.isNotifyOnSupportEscalation(),
                s.isNotifyOnInvoiceOverdue(),
                s.getUpdatedAt()
        );
    }

    public CmsSettingsDto toCmsSettingsDto(CmsSetting s) {
        return new CmsSettingsDto(
                s.getSiteTitle(),
                s.getMetaDescription(),
                s.isAnnouncementBannerEnabled(),
                s.getAnnouncementBannerText(),
                s.isMaintenanceMode(),
                s.getBasicPlanPrice(),
                s.getStandardPlanPrice(),
                s.getPremiumPlanPrice(),
                s.getEnterprisePlanPrice(),
                s.getUpdatedAt()
        );
    }

    public WebsitePlanPricesDto toWebsitePlanPricesDto(CmsSetting s) {
        return new WebsitePlanPricesDto(
                s.getBasicPlanPrice(),
                s.getStandardPlanPrice(),
                s.getPremiumPlanPrice(),
                s.getEnterprisePlanPrice(),
                s.getUpdatedAt()
        );
    }
}
