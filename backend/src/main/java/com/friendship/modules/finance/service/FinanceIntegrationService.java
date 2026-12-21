package com.friendship.modules.finance.service;

import com.friendship.entity.Expense;
import com.friendship.entity.Invoice;
import com.friendship.entity.Payment;
import com.friendship.enums.ExpenseStatus;
import com.friendship.enums.PaymentStatus;
import com.friendship.modules.finance.entity.ExpenseCategoryEntity;
import com.friendship.modules.finance.entity.ExpenseRecord;
import com.friendship.modules.finance.entity.FinancialAccount;
import com.friendship.modules.finance.entity.FinancialTransaction;
import com.friendship.modules.finance.entity.IncomeRecord;
import com.friendship.modules.finance.enums.EntryType;
import com.friendship.modules.finance.enums.FinanceExpenseApprovalStatus;
import com.friendship.modules.finance.enums.IncomeSourceType;
import com.friendship.modules.finance.enums.IncomeStatus;
import com.friendship.modules.finance.enums.LedgerTransactionType;
import com.friendship.modules.finance.repository.ExpenseCategoryRepository;
import com.friendship.modules.finance.repository.ExpenseRecordRepository;
import com.friendship.modules.finance.repository.IncomeRecordRepository;
import com.friendship.modules.finance.service.LedgerService.JournalLine;
import com.friendship.modules.payments.entity.PaymentRefund;
import com.friendship.modules.payments.repository.PaymentRefundRepository;
import com.friendship.repository.ExpenseRepository;
import com.friendship.repository.InvoiceRepository;
import com.friendship.repository.PaymentRepository;
import com.friendship.util.CodeGenerator;
import java.math.BigDecimal;
import java.time.Instant;
import java.time.LocalDate;
import java.time.ZoneId;
import java.util.List;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/**
 * Automatic idempotent integration between existing Billing/Payments/Expenses workflows
 * and the centralized Double-Entry Financial Ledger.
 */
@Slf4j
@Service
@RequiredArgsConstructor
public class FinanceIntegrationService {

    private static final ZoneId IST = ZoneId.of("Asia/Kolkata");

    private final LedgerService ledgerService;
    private final IncomeRecordRepository incomeRecordRepository;
    private final ExpenseRecordRepository expenseRecordRepository;
    private final ExpenseCategoryRepository expenseCategoryRepository;
    private final InvoiceRepository invoiceRepository;
    private final PaymentRepository paymentRepository;
    private final PaymentRefundRepository paymentRefundRepository;
    private final ExpenseRepository legacyExpenseRepository;

    @Transactional
    public void onInvoiceIssued(Invoice invoice) {
        if (invoice == null || invoice.getId() == null || invoice.getGrandTotal() == null) {
            return;
        }
        if (invoice.getPaymentStatus() == PaymentStatus.DRAFT
                || invoice.getPaymentStatus() == PaymentStatus.VOID
                || invoice.getPaymentStatus() == PaymentStatus.CANCELLED
                || invoice.getGrandTotal().compareTo(BigDecimal.ZERO) <= 0) {
            return;
        }

        // Recording receivable boosts Recognized Revenue (DR Accounts Receivable / CR Service Revenue) without touching cash!
        FinancialAccount arAccount = ledgerService.requireSystemAccount("1200");
        FinancialAccount revenueAccount = ledgerService.requireSystemAccount("4000");

        ledgerService.postJournal(
                LedgerTransactionType.INCOME_ACCRUAL,
                "CLIENT_INVOICE",
                invoice.getIssueDate(),
                "INVOICE",
                invoice.getId(),
                arAccount,
                null,
                "INV-ACCRUAL-" + invoice.getId(),
                "Invoice issued: " + invoice.getInvoiceNumber() + " — " + invoice.getTitle(),
                List.of(
                        new JournalLine(arAccount, EntryType.DEBIT, invoice.getGrandTotal(), invoice.getProject(), invoice.getInvoiceNumber()),
                        new JournalLine(revenueAccount, EntryType.CREDIT, invoice.getGrandTotal(), invoice.getProject(), invoice.getInvoiceNumber())
                ),
                "system"
        );
    }

    @Transactional
    public void onInvoiceVoidedOrDeleted(Invoice invoice, String reason) {
        if (invoice == null || invoice.getId() == null) {
            return;
        }
        ledgerService.reverseByIdempotencyKeyIfActive(
                "INV-ACCRUAL-" + invoice.getId(),
                reason != null ? reason : ("Invoice " + invoice.getInvoiceNumber() + " voided/deleted"),
                "system"
        );
    }

    @Transactional
    public void onClientPaymentSettled(Payment payment) {
        if (payment == null || payment.getId() == null) {
            return;
        }
        String st = payment.getStatus() != null ? payment.getStatus().trim().toUpperCase() : "";
        boolean isSettledFamily = "SETTLED".equals(st) || "RECONCILED".equals(st)
                || "PARTIALLY_REFUNDED".equals(st) || "REFUNDED".equals(st);
        if (!isSettledFamily) {
            return;
        }
        if (payment.getAmount() == null || payment.getAmount().compareTo(BigDecimal.ZERO) <= 0) {
            return;
        }
        if (incomeRecordRepository.findByPaymentId(payment.getId()).isPresent()) {
            return;
        }

        FinancialAccount cashAccount = ledgerService.resolvePreferredCashAccount(payment.getMethodLabel(), null);
        Invoice invoice = payment.getInvoice();
        FinancialAccount creditAccount = invoice != null
                ? ledgerService.requireSystemAccount("1200")
                : ledgerService.requireSystemAccount("4000");

        LocalDate paidDate = payment.getPaidAt() != null
                ? payment.getPaidAt().atZone(IST).toLocalDate()
                : LocalDate.now(IST);

        com.friendship.entity.Project linkedProject = invoice != null ? invoice.getProject() : payment.getProject();
        FinancialTransaction txn = ledgerService.postJournal(
                LedgerTransactionType.CASH_RECEIPT,
                invoice != null ? "CLIENT_PAYMENT" : "ADVANCE",
                paidDate,
                "PAYMENT",
                payment.getId(),
                cashAccount,
                payment.getMethodLabel(),
                "PAY-RECEIPT-" + payment.getId(),
                "Payment settled (" + payment.getReceiptNumber() + ") via " + payment.getMethodLabel(),
                List.of(
                        new JournalLine(cashAccount, EntryType.DEBIT, payment.getAmount(),
                                linkedProject, payment.getReceiptNumber()),
                        new JournalLine(creditAccount, EntryType.CREDIT, payment.getAmount(),
                                linkedProject, payment.getReceiptNumber())
                ),
                "system"
        );

        IncomeRecord income = new IncomeRecord();
        income.setIncomeNumber(CodeGenerator.nextPrefixedCode("INC", incomeRecordRepository.count() + 1L));
        income.setSourceType(invoice != null ? IncomeSourceType.CLIENT_PAYMENT : IncomeSourceType.ADVANCE);
        income.setTitle(invoice != null
                ? "Payment for " + invoice.getInvoiceNumber() + " (" + invoice.getTitle() + ")"
                : "Advance payment " + payment.getReceiptNumber());
        income.setOrganization(payment.getOrganization());
        income.setProject(linkedProject);
        income.setInvoice(invoice);
        income.setPayment(payment);
        income.setAccount(cashAccount);
        income.setAmount(payment.getAmount());
        income.setCurrency(payment.getCurrency());
        income.setPaymentMethod(payment.getMethodLabel());
        income.setTransactionReference(payment.getReferenceNumber());
        income.setIncomeDate(paidDate);
        income.setStatus(IncomeStatus.PAID);
        income.setLedgerTransactionId(txn.getId());
        income.setNotes(payment.getNotes());
        incomeRecordRepository.save(income);
    }

    @Transactional
    public void onPaymentRefunded(Payment payment, BigDecimal refundAmount, String reason, String refundKey) {
        if (payment == null || refundAmount == null || refundAmount.compareTo(BigDecimal.ZERO) <= 0) {
            return;
        }
        FinancialAccount cashAccount = ledgerService.resolvePreferredCashAccount(payment.getMethodLabel(), null);
        FinancialAccount revenueAccount = ledgerService.requireSystemAccount("4000");

        String idem = "PAY-REFUND-" + payment.getId() + "-" + (refundKey != null ? refundKey : Instant.now().toEpochMilli());
        ledgerService.postJournal(
                LedgerTransactionType.REFUND,
                "CLIENT_REFUND",
                LocalDate.now(IST),
                "PAYMENT_REFUND",
                payment.getId(),
                cashAccount,
                payment.getMethodLabel(),
                idem,
                "Refund processed for " + payment.getReceiptNumber() + (reason != null ? ": " + reason : ""),
                List.of(
                        new JournalLine(revenueAccount, EntryType.DEBIT, refundAmount,
                                payment.getInvoice() != null ? payment.getInvoice().getProject() : null, payment.getReceiptNumber()),
                        new JournalLine(cashAccount, EntryType.CREDIT, refundAmount,
                                payment.getInvoice() != null ? payment.getInvoice().getProject() : null, payment.getReceiptNumber())
                ),
                "system"
        );

        incomeRecordRepository.findByPaymentId(payment.getId()).ifPresent(inc -> {
            BigDecimal totalRefunded = payment.getRefundedAmount() != null ? payment.getRefundedAmount() : refundAmount;
            inc.setRefundedAmount(totalRefunded);
            inc.setStatus(totalRefunded.compareTo(inc.getAmount()) >= 0
                    ? IncomeStatus.REFUNDED
                    : IncomeStatus.PARTIALLY_REFUNDED);
            incomeRecordRepository.save(inc);
        });
    }

    @Transactional
    public void onLegacyExpenseSynced(Expense legacyExpense) {
        if (legacyExpense == null || legacyExpense.getId() == null) {
            return;
        }
        ExpenseRecord rec = expenseRecordRepository.findByLegacyExpenseId(legacyExpense.getId())
                .orElseGet(() -> {
                    ExpenseRecord created = new ExpenseRecord();
                    created.setExpenseNumber(CodeGenerator.nextPrefixedCode("FINEXP", expenseRecordRepository.count() + 1L));
                    created.setLegacyExpense(legacyExpense);
                    return created;
                });

        String catCode = normalizeCategoryCode(legacyExpense.getCategory());
        rec.setCategoryCode(catCode);
        rec.setTitle(legacyExpense.getTitle());
        rec.setProject(legacyExpense.getProject());
        rec.setExpenseDate(legacyExpense.getExpenseDate());
        rec.setAmount(legacyExpense.getAmount());
        rec.setCurrency(legacyExpense.getCurrency() != null ? legacyExpense.getCurrency() : "INR");
        rec.setNotes(legacyExpense.getNotes());
        rec.setCreatedBy(legacyExpense.getRecordedBy());

        boolean approved = legacyExpense.getStatus() == ExpenseStatus.APPROVED;

        rec.setApprovalStatus(approved
                ? FinanceExpenseApprovalStatus.APPROVED
                : FinanceExpenseApprovalStatus.DRAFT);
        ExpenseRecord saved = expenseRecordRepository.save(rec);

        if (approved && saved.getAccrualTxnId() == null) {
            ExpenseCategoryEntity cat = resolveCategoryEntity(catCode);
            FinancialAccount apAccount = ledgerService.requireSystemAccount("2000");
            FinancialTransaction accrual = ledgerService.postJournal(
                    LedgerTransactionType.EXPENSE_ACCRUAL,
                    cat.getCode(),
                    saved.getExpenseDate(),
                    "EXPENSE",
                    saved.getId(),
                    cat.getLedgerAccount(),
                    null,
                    "EXP-ACCRUAL-" + saved.getId(),
                    "Expense accrued: " + saved.getTitle(),
                    List.of(
                            new JournalLine(cat.getLedgerAccount(), EntryType.DEBIT, saved.getAmount(), saved.getProject(), saved.getExpenseNumber()),
                            new JournalLine(apAccount, EntryType.CREDIT, saved.getAmount(), saved.getProject(), saved.getExpenseNumber())
                    ),
                    "system"
            );
            saved.setAccrualTxnId(accrual.getId());
            expenseRecordRepository.save(saved);
        }
    }

    @Transactional
    public int backfillLegacyRecords() {
        int synced = 0;
        for (Invoice inv : invoiceRepository.findAll()) {
            onInvoiceIssued(inv);
            synced++;
        }
        for (Payment p : paymentRepository.findAll()) {
            if (incomeRecordRepository.findByPaymentId(p.getId()).isEmpty()) {
                onClientPaymentSettled(p);
                synced++;
            }
            for (PaymentRefund refund : paymentRefundRepository.findByPaymentIdOrderByCreatedAtDescIdDesc(p.getId())) {
                if (!"FAILED".equalsIgnoreCase(refund.getStatus())) {
                    String key = refund.getStripeRefundId() != null
                            ? "STR-" + refund.getStripeRefundId()
                            : refund.getRazorpayRefundId() != null
                                    ? "RP-" + refund.getRazorpayRefundId()
                                    : "REF-" + refund.getId();
                    onPaymentRefunded(p, refund.getAmount(), refund.getReason(), key);
                }
            }
        }
        for (Expense exp : legacyExpenseRepository.findAll()) {
            if (expenseRecordRepository.findByLegacyExpenseId(exp.getId()).isEmpty()) {
                onLegacyExpenseSynced(exp);
                synced++;
            }
        }
        log.info("Finance legacy backfill complete (processed {} historical records idempotently).", synced);
        return synced;
    }

    public ExpenseCategoryEntity resolveCategoryEntity(String categoryCode) {
        String normalized = normalizeCategoryCode(categoryCode);
        return expenseCategoryRepository.findByCodeIgnoreCase(normalized)
                .orElseGet(() -> expenseCategoryRepository.findByCodeIgnoreCase("OTHER_EXPENSES")
                        .orElseThrow());
    }

    public String normalizeCategoryCode(String raw) {
        if (raw == null || raw.isBlank()) {
            return "OTHER_EXPENSES";
        }
        String key = raw.trim().toUpperCase().replaceAll("[^A-Z0-9]+", "_");
        return expenseCategoryRepository.findByCodeIgnoreCase(key).isPresent() ? key : "OTHER_EXPENSES";
    }
}
