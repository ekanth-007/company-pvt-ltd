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
@Table(name = "notification_settings")
public class NotificationSetting {

    @Id
    private Long id = 1L;

    @Column(name = "digest_frequency", nullable = false, length = 30)
    private String digestFrequency = "DAILY";

    @Column(name = "escalation_email", length = 255)
    private String escalationEmail;

    @Column(name = "enable_email_notifications", nullable = false)
    private boolean enableEmailNotifications = true;

    @Column(name = "enable_in_app_notifications", nullable = false)
    private boolean enableInAppNotifications = true;

    @Column(name = "notify_on_new_enquiry", nullable = false)
    private boolean notifyOnNewEnquiry = true;

    @Column(name = "notify_on_quotation_approval", nullable = false)
    private boolean notifyOnQuotationApproval = true;

    @Column(name = "notify_on_support_escalation", nullable = false)
    private boolean notifyOnSupportEscalation = true;

    @Column(name = "notify_on_invoice_overdue", nullable = false)
    private boolean notifyOnInvoiceOverdue = true;

    @Column(name = "updated_at", nullable = false)
    private Instant updatedAt = Instant.now();
}
