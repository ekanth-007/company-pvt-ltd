package com.friendship.entity;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import java.time.Instant;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

@Getter
@Setter
@NoArgsConstructor
@Entity
@Table(name = "organization_settings")
public class OrganizationSetting {

    @Id
    private Long id = 1L;

    @Column(name = "company_name", nullable = false, length = 200)
    private String companyName;

    @Column(name = "legal_name", nullable = false, length = 255)
    private String legalName;

    @Column(name = "support_email", nullable = false, length = 255)
    private String supportEmail;

    @Column(name = "support_phone", length = 40)
    private String supportPhone;

    @Column(name = "website_url", length = 255)
    private String websiteUrl;

    @Column(name = "default_timezone", nullable = false, length = 64)
    private String defaultTimezone = "Asia/Kolkata";

    @Column(name = "default_currency", nullable = false, length = 3, columnDefinition = "CHAR(3)")
    private String defaultCurrency = "INR";

    @Column(name = "gst_or_tax_id", length = 60)
    private String gstOrTaxId;

    @Column(name = "business_address", columnDefinition = "TEXT")
    private String businessAddress;

    @Column(name = "payment_beneficiary_name", length = 200)
    private String paymentBeneficiaryName;

    @Column(name = "payment_bank_name", length = 150)
    private String paymentBankName;

    @Column(name = "payment_account_number", length = 80)
    private String paymentAccountNumber;

    @Column(name = "payment_ifsc_code", length = 40)
    private String paymentIfscCode;

    @Column(name = "payment_upi_id", length = 120)
    private String paymentUpiId;

    @Column(name = "payment_instructions", length = 1000)
    private String paymentInstructions;

    @Column(name = "updated_at", nullable = false)
    private Instant updatedAt = Instant.now();
}
