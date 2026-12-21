package com.friendship.modules.finance.entity;

import com.friendship.entity.BaseAuditEntity;
import com.friendship.entity.Expense;
import com.friendship.entity.Project;
import com.friendship.entity.User;
import com.friendship.modules.finance.enums.FinanceExpenseApprovalStatus;
import com.friendship.modules.finance.enums.FinanceExpensePaymentStatus;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.FetchType;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.Table;
import jakarta.persistence.Version;
import java.math.BigDecimal;
import java.time.Instant;
import java.time.LocalDate;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

@Getter
@Setter
@NoArgsConstructor
@Entity
@Table(name = "expense_records")
public class ExpenseRecord extends BaseAuditEntity {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "expense_number", nullable = false, unique = true, length = 50)
    private String expenseNumber;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "legacy_expense_id", unique = true)
    private Expense legacyExpense;

    @Column(name = "category_code", nullable = false, length = 60)
    private String categoryCode;

    @Column(nullable = false, length = 200)
    private String title;

    @Column(name = "vendor_name", length = 160)
    private String vendorName;

    @Column(name = "vendor_invoice_no", length = 100)
    private String vendorInvoiceNo;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "project_id")
    private Project project;

    @Column(name = "provider_name", length = 120)
    private String providerName;

    @Column(name = "service_type", length = 80)
    private String serviceType;

    @Column(name = "expense_date", nullable = false)
    private LocalDate expenseDate;

    @Column(name = "due_date")
    private LocalDate dueDate;

    @Column(nullable = false, precision = 15, scale = 2)
    private BigDecimal amount;

    @Column(name = "paid_amount", nullable = false, precision = 15, scale = 2)
    private BigDecimal paidAmount = BigDecimal.ZERO;

    @Column(nullable = false, length = 3, columnDefinition = "CHAR(3)")
    private String currency = "INR";

    @Enumerated(EnumType.STRING)
    @Column(name = "payment_status", nullable = false, length = 24)
    private FinanceExpensePaymentStatus paymentStatus = FinanceExpensePaymentStatus.UNPAID;

    @Enumerated(EnumType.STRING)
    @Column(name = "approval_status", nullable = false, length = 24)
    private FinanceExpenseApprovalStatus approvalStatus = FinanceExpenseApprovalStatus.DRAFT;

    @Column(name = "is_recurring", nullable = false)
    private boolean recurring = false;

    @Column(name = "recurrence_cycle", length = 24)
    private String recurrenceCycle;

    @Column(name = "next_renewal_date")
    private LocalDate nextRenewalDate;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "payment_account_id")
    private FinancialAccount paymentAccount;

    @Column(name = "payment_method", length = 80)
    private String paymentMethod;

    @Column(name = "accrual_txn_id")
    private Long accrualTxnId;

    @Column(name = "payment_txn_id")
    private Long paymentTxnId;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "approved_by")
    private User approvedBy;

    @Column(name = "approved_at")
    private Instant approvedAt;

    @Column(columnDefinition = "TEXT")
    private String notes;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "created_by")
    private User createdBy;

    @Version
    @Column(nullable = false)
    private long version = 0L;
}
