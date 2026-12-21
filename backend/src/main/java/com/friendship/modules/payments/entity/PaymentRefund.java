package com.friendship.modules.payments.entity;

import com.friendship.entity.BaseAuditEntity;
import com.friendship.entity.Payment;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.FetchType;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.Table;
import jakarta.persistence.Version;
import java.math.BigDecimal;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

@Getter
@Setter
@NoArgsConstructor
@Entity
@Table(name = "payment_refunds")
public class PaymentRefund extends BaseAuditEntity {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "payment_id", nullable = false)
    private Payment payment;

    @Column(name = "razorpay_refund_id", unique = true, length = 100)
    private String razorpayRefundId;

    @Column(name = "stripe_refund_id", unique = true, length = 120)
    private String stripeRefundId;

    @Column(nullable = false, precision = 15, scale = 2)
    private BigDecimal amount;

    @Column(name = "amount_in_paise", nullable = false)
    private Long amountInPaise;

    @Column(nullable = false, length = 3, columnDefinition = "CHAR(3)")
    private String currency = "INR";

    @Column(nullable = false, length = 30)
    private String status;

    @Column(length = 500)
    private String reason;

    @Column(name = "initiated_by_user_id")
    private Long initiatedByUserId;

    @Column(name = "idempotency_key", unique = true, length = 120)
    private String idempotencyKey;

    @Version
    @Column(nullable = false)
    private long version = 0L;
}
