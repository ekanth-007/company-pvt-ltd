package com.friendship.modules.finance.service;

import com.friendship.config.AppProperties;
import com.friendship.config.AttendanceClockConfig.SwitchableClock;
import com.friendship.entity.Invoice;
import com.friendship.entity.Organization;
import com.friendship.entity.Payment;
import com.friendship.entity.Project;
import com.friendship.entity.User;
import com.friendship.enums.PaymentStatus;
import com.friendship.enums.ProjectStatus;
import com.friendship.enums.RoleCode;
import com.friendship.exception.BusinessRuleException;
import com.friendship.exception.ResourceNotFoundException;
import com.friendship.modules.finance.dto.FinanceRequests.AccountTransferRequest;
import com.friendship.modules.finance.dto.FinanceRequests.EmployeeCompensationRequest;
import com.friendship.modules.finance.dto.FinanceRequests.ExpenseRecordUpsertRequest;
import com.friendship.modules.finance.dto.FinanceRequests.FinancialAccountCreateRequest;
import com.friendship.modules.finance.dto.FinanceRequests.FinancialBudgetUpsertRequest;
import com.friendship.modules.finance.dto.FinanceRequests.GeneratePayrollRequest;
import com.friendship.modules.finance.dto.FinanceRequests.IncomeCreateRequest;
import com.friendship.modules.finance.dto.FinanceRequests.PayExpenseRequest;
import com.friendship.modules.finance.dto.FinanceRequests.PayPayrollRequest;
import com.friendship.modules.finance.dto.FinanceRequests.ReconcileAccountRequest;
import com.friendship.modules.finance.dto.FinanceRequests.ReversalRequest;
import com.friendship.modules.finance.dto.FinanceResponses.BudgetStatusDto;
import com.friendship.modules.finance.dto.FinanceResponses.CategoryBreakdownDto;
import com.friendship.modules.finance.dto.FinanceResponses.EmployeeCompensationDto;
import com.friendship.modules.finance.dto.FinanceResponses.ExpenseRecordDto;
import com.friendship.modules.finance.dto.FinanceResponses.FinanceAccountDto;
import com.friendship.modules.finance.dto.FinanceResponses.FinanceAuditDto;
import com.friendship.modules.finance.dto.FinanceResponses.FinanceEntryDto;
import com.friendship.modules.finance.dto.FinanceResponses.FinanceKpisDto;
import com.friendship.modules.finance.dto.FinanceResponses.FinanceOverviewResponse;
import com.friendship.modules.finance.dto.FinanceResponses.FinanceReportResponse;
import com.friendship.modules.finance.dto.FinanceResponses.FinanceTransactionDto;
import com.friendship.modules.finance.dto.FinanceResponses.IncomeRecordDto;
import com.friendship.modules.finance.dto.FinanceResponses.InfrastructureOverviewDto;
import com.friendship.modules.finance.dto.FinanceResponses.PayrollEntryDto;
import com.friendship.modules.finance.dto.FinanceResponses.ProjectProfitabilityDto;
import com.friendship.modules.finance.dto.FinanceResponses.SeriesPointDto;
import com.friendship.modules.finance.entity.EmployeeCompensation;
import com.friendship.modules.finance.entity.ExpenseCategoryEntity;
import com.friendship.modules.finance.entity.ExpenseRecord;
import com.friendship.modules.finance.entity.FinancialAccount;
import com.friendship.modules.finance.entity.FinancialAttachment;
import com.friendship.modules.finance.entity.FinancialBudget;
import com.friendship.modules.finance.entity.FinancialEntry;
import com.friendship.modules.finance.entity.FinancialReconciliation;
import com.friendship.modules.finance.entity.FinancialTransaction;
import com.friendship.modules.finance.entity.IncomeRecord;
import com.friendship.modules.finance.entity.PayrollRecord;
import com.friendship.modules.finance.enums.AccountClass;
import com.friendship.modules.finance.enums.EntryType;
import com.friendship.modules.finance.enums.FinanceBudgetType;
import com.friendship.modules.finance.enums.FinanceExpenseApprovalStatus;
import com.friendship.modules.finance.enums.FinanceExpensePaymentStatus;
import com.friendship.modules.finance.enums.IncomeSourceType;
import com.friendship.modules.finance.enums.IncomeStatus;
import com.friendship.modules.finance.enums.LedgerTransactionType;
import com.friendship.modules.finance.enums.PayrollPaymentStatus;
import com.friendship.modules.finance.repository.EmployeeCompensationRepository;
import com.friendship.modules.finance.repository.ExpenseCategoryRepository;
import com.friendship.modules.finance.repository.ExpenseRecordRepository;
import com.friendship.modules.finance.repository.FinancialAccountRepository;
import com.friendship.modules.finance.repository.FinancialAttachmentRepository;
import com.friendship.modules.finance.repository.FinancialAuditLogRepository;
import com.friendship.modules.finance.repository.FinancialBudgetRepository;
import com.friendship.modules.finance.repository.FinancialEntryRepository;
import com.friendship.modules.finance.repository.FinancialReconciliationRepository;
import com.friendship.modules.finance.repository.FinancialTransactionRepository;
import com.friendship.modules.finance.repository.IncomeRecordRepository;
import com.friendship.modules.finance.repository.PayrollRecordRepository;
import com.friendship.modules.finance.service.LedgerService.JournalLine;
import com.friendship.modules.payments.service.PaymentGatewayContext;
import com.friendship.repository.EmployeeProfileRepository;
import com.friendship.repository.InvoiceRepository;
import com.friendship.repository.OrganizationRepository;
import com.friendship.repository.PaymentRepository;
import com.friendship.repository.ProjectRepository;
import com.friendship.repository.UserRepository;
import com.friendship.security.SecurityUtils;
import com.friendship.service.impl.ProjectPaymentSummaryHelper;
import com.friendship.service.impl.ProjectPaymentSummaryHelper.ProjectPaymentSummary;
import com.friendship.util.CodeGenerator;
import com.friendship.util.FileUploadSecurity;
import com.friendship.util.FileUploadSecurity.ValidatedUpload;
import java.io.IOException;
import java.math.BigDecimal;
import java.math.RoundingMode;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.Paths;
import java.time.DayOfWeek;
import java.time.LocalDate;
import java.time.YearMonth;
import java.time.ZoneId;
import java.time.format.DateTimeFormatter;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Set;
import java.util.UUID;
import java.util.stream.Collectors;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.multipart.MultipartFile;

@Service
@RequiredArgsConstructor
public class FinanceManagementServiceImpl implements FinanceManagementService {

    private static final ZoneId IST = ZoneId.of("Asia/Kolkata");
    private static final Set<String> INFRA_CODES = Set.of(
            "INFRASTRUCTURE", "CLOUD_HOSTING", "SERVERS", "DATABASE_HOSTING", "DOMAIN_SSL"
    );
    private static final Set<String> SOFTWARE_CODES = Set.of(
            "SOFTWARE_SUBSCRIPTIONS", "API_SERVICES"
    );

    private final SwitchableClock attendanceClock;
    private final AppProperties appProperties;
    private final LedgerService ledgerService;
    private final FinanceIntegrationService integrationService;
    private final FinancialAccountRepository accountRepository;
    private final FinancialTransactionRepository transactionRepository;
    private final FinancialEntryRepository entryRepository;
    private final ExpenseCategoryRepository categoryRepository;
    private final IncomeRecordRepository incomeRepository;
    private final ExpenseRecordRepository expenseRepository;
    private final EmployeeCompensationRepository compensationRepository;
    private final PayrollRecordRepository payrollRepository;
    private final FinancialBudgetRepository budgetRepository;
    private final FinancialAttachmentRepository attachmentRepository;
    private final FinancialReconciliationRepository reconciliationRepository;
    private final FinancialAuditLogRepository auditLogRepository;
    private final InvoiceRepository invoiceRepository;
    private final PaymentRepository paymentRepository;
    private final OrganizationRepository organizationRepository;
    private final ProjectRepository projectRepository;
    private final UserRepository userRepository;
    private final EmployeeProfileRepository employeeProfileRepository;
    private final ProjectPaymentSummaryHelper projectPaymentSummaryHelper;

    @Override
    @Transactional(readOnly = true)
    public FinanceOverviewResponse getOverview(String period, LocalDate startDate, LocalDate endDate) {
        DateRange range = resolveDateRange(period, startDate, endDate);
        FinanceKpisDto kpis = computeKpis(range.start(), range.end());

        List<SeriesPointDto> monthlyTrend = buildMonthlyTrend(range.end());
        List<CategoryBreakdownDto> expenseBreakdown = buildExpenseBreakdown(range.start(), range.end(), false);
        List<CategoryBreakdownDto> infraBreakdown = buildExpenseBreakdown(range.start(), range.end(), true);
        List<ProjectProfitabilityDto> profitability = listProjectProfitability();
        List<FinanceTransactionDto> recentTxns = transactionRepository.findTop100ByOrderByTransactionDateDescIdDesc()
                .stream().limit(12).map(this::toTxnDto).toList();

        List<Map<String, Object>> pendingClientPayments = invoiceRepository.findAll().stream()
                .filter(inv -> inv.getPaymentStatus() != PaymentStatus.DRAFT
                        && inv.getPaymentStatus() != PaymentStatus.VOID
                        && inv.getPaymentStatus() != PaymentStatus.CANCELLED
                        && inv.getBalanceDue() != null
                        && inv.getBalanceDue().compareTo(BigDecimal.ZERO) > 0)
                .sorted(Comparator.comparing(Invoice::getDueDate))
                .limit(10)
                .map(inv -> {
                    Map<String, Object> m = new LinkedHashMap<>();
                    m.put("invoiceId", inv.getId());
                    m.put("invoiceNumber", inv.getInvoiceNumber());
                    m.put("title", inv.getTitle());
                    m.put("clientName", inv.getOrganization() != null ? inv.getOrganization().getName() : "—");
                    m.put("dueDate", inv.getDueDate());
                    m.put("balanceDue", inv.getBalanceDue());
                    m.put("status", inv.getPaymentStatus().name());
                    return m;
                })
                .toList();

        LocalDate today = todayIst();
        List<ExpenseRecordDto> upcomingRecurring = expenseRepository.findByNextRenewalDateNotNullOrderByNextRenewalDateAsc()
                .stream()
                .filter(e -> e.getApprovalStatus() != FinanceExpenseApprovalStatus.REVERSED)
                .filter(e -> !e.getNextRenewalDate().isBefore(today.minusDays(7)))
                .limit(10)
                .map(this::toExpenseDto)
                .toList();

        List<BudgetStatusDto> budgets = listBudgets();

        Map<String, Object> filters = new LinkedHashMap<>();
        filters.put("period", range.period());
        filters.put("startDate", range.start());
        filters.put("endDate", range.end());

        return new FinanceOverviewResponse(
                kpis,
                monthlyTrend,
                expenseBreakdown,
                infraBreakdown,
                profitability,
                recentTxns,
                pendingClientPayments,
                upcomingRecurring,
                budgets,
                filters
        );
    }

    @Override
    @Transactional(readOnly = true)
    public List<IncomeRecordDto> listIncome(
            String search, String status, String sourceType, LocalDate startDate, LocalDate endDate) {
        String needle = trimToNull(search);
        return incomeRepository.findAllByOrderByIncomeDateDescIdDesc().stream()
                .filter(r -> startDate == null || !r.getIncomeDate().isBefore(startDate))
                .filter(r -> endDate == null || !r.getIncomeDate().isAfter(endDate))
                .filter(r -> status == null || status.isBlank() || "ALL".equalsIgnoreCase(status)
                        || r.getStatus().name().equalsIgnoreCase(status))
                .filter(r -> sourceType == null || sourceType.isBlank() || "ALL".equalsIgnoreCase(sourceType)
                        || r.getSourceType().name().equalsIgnoreCase(sourceType))
                .filter(r -> {
                    if (needle == null) return true;
                    String q = needle.toLowerCase(Locale.ROOT);
                    return r.getTitle().toLowerCase(Locale.ROOT).contains(q)
                            || r.getIncomeNumber().toLowerCase(Locale.ROOT).contains(q)
                            || (r.getTransactionReference() != null
                                    && r.getTransactionReference().toLowerCase(Locale.ROOT).contains(q));
                })
                .map(this::toIncomeDto)
                .toList();
    }

    @Override
    @Transactional
    public IncomeRecordDto createManualIncome(IncomeCreateRequest request, String ipAddress) {
        Organization org = request.organizationId() != null
                ? organizationRepository.findById(request.organizationId())
                        .orElseThrow(() -> new ResourceNotFoundException("Client organization not found."))
                : null;
        Project project = request.projectId() != null
                ? projectRepository.findByIdAndDeletedAtIsNull(request.projectId())
                        .orElseThrow(() -> new ResourceNotFoundException("Project not found."))
                : null;
        Invoice invoice = request.invoiceId() != null
                ? invoiceRepository.findLockedById(request.invoiceId())
                        .orElseThrow(() -> new ResourceNotFoundException("Invoice not found."))
                : null;

        IncomeStatus targetStatus = request.status() != null ? request.status() : IncomeStatus.PAID;
        BigDecimal requestedAmount = request.amount().setScale(2, RoundingMode.HALF_UP);
        if (invoice != null && (targetStatus == IncomeStatus.PAID || targetStatus == IncomeStatus.PARTIALLY_PAID)) {
            if (invoice.getPaymentStatus() == PaymentStatus.DRAFT
                    || invoice.getPaymentStatus() == PaymentStatus.VOID
                    || invoice.getPaymentStatus() == PaymentStatus.CANCELLED) {
                throw new BusinessRuleException("INVALID_INVOICE_STATE",
                        "Cannot record income against DRAFT, VOID, or CANCELLED invoices.");
            }
            if (invoice.getBalanceDue() != null && requestedAmount.compareTo(invoice.getBalanceDue()) > 0) {
                throw new BusinessRuleException("OVERPAYMENT_REJECTED",
                        "Income amount (" + requestedAmount + ") exceeds remaining invoice balance due ("
                                + invoice.getBalanceDue() + ").");
            }
        }
        FinancialAccount account = ledgerService.resolvePreferredCashAccount(request.paymentMethod(), request.accountId());

        IncomeRecord rec = new IncomeRecord();
        rec.setIncomeNumber(CodeGenerator.nextPrefixedCode("INC", incomeRepository.count() + 1L));
        rec.setSourceType(request.sourceType());
        rec.setTitle(request.title().trim());
        rec.setOrganization(org != null ? org : (invoice != null ? invoice.getOrganization() : null));
        rec.setProject(project != null ? project : (invoice != null ? invoice.getProject() : null));
        rec.setInvoice(invoice);
        rec.setAccount(account);
        rec.setAmount(requestedAmount);
        rec.setCurrency("INR");
        rec.setPaymentMethod(request.paymentMethod().trim());
        rec.setTransactionReference(trimToNull(request.transactionReference()));
        rec.setIncomeDate(request.incomeDate());
        rec.setStatus(targetStatus);
        rec.setNotes(trimToNull(request.notes()));
        rec.setCreatedBy(resolveActor());
        IncomeRecord saved = incomeRepository.save(rec);

        if (targetStatus == IncomeStatus.PAID || targetStatus == IncomeStatus.PARTIALLY_PAID) {
            String revCode = (request.sourceType() == IncomeSourceType.MAINTENANCE
                    || request.sourceType() == IncomeSourceType.SUBSCRIPTION) ? "4100" : "4000";
            FinancialAccount creditAccount = invoice != null
                    ? ledgerService.requireSystemAccount("1200")
                    : ledgerService.requireSystemAccount(revCode);

            FinancialTransaction txn = ledgerService.postJournal(
                    LedgerTransactionType.CASH_RECEIPT,
                    request.sourceType().name(),
                    saved.getIncomeDate(),
                    "INCOME",
                    saved.getId(),
                    account,
                    saved.getPaymentMethod(),
                    "MANUAL-INC-" + saved.getId(),
                    "Manual income receipt: " + saved.getTitle(),
                    List.of(
                            new JournalLine(account, EntryType.DEBIT, saved.getAmount(), saved.getProject(), saved.getIncomeNumber()),
                            new JournalLine(creditAccount, EntryType.CREDIT, saved.getAmount(), saved.getProject(), saved.getIncomeNumber())
                    ),
                    ipAddress
            );
            saved.setLedgerTransactionId(txn.getId());
            saved = incomeRepository.save(saved);

            if (invoice != null && invoice.getBalanceDue() != null) {
                recomputeInvoiceSettlementWithIncome(invoice);
            }
        } else {
            ledgerService.recordAudit("INCOME_RECORDED_PENDING", "INCOME", String.valueOf(saved.getId()), null,
                    "{\"incomeNumber\":\"" + saved.getIncomeNumber() + "\",\"status\":\"" + targetStatus + "\"}", ipAddress);
        }

        return toIncomeDto(saved);
    }

    @Override
    @Transactional
    public IncomeRecordDto reverseIncome(Long incomeId, ReversalRequest request, String ipAddress) {
        IncomeRecord rec = incomeRepository.findById(incomeId)
                .orElseThrow(() -> new ResourceNotFoundException("Income record not found."));
        if (rec.getStatus() == IncomeStatus.REFUNDED) {
            throw new BusinessRuleException("ALREADY_REVERSED", "Income record is already refunded/reversed.");
        }
        if (rec.getLedgerTransactionId() != null) {
            ledgerService.reverseTransaction(rec.getLedgerTransactionId(), request.reason(), ipAddress);
        }
        rec.setStatus(IncomeStatus.REFUNDED);
        rec.setRefundedAmount(rec.getAmount());
        rec.setNotes((rec.getNotes() != null ? rec.getNotes() + "\n" : "") + "[REVERSED] " + request.reason());
        IncomeRecord saved = incomeRepository.save(rec);
        if (saved.getInvoice() != null) {
            Invoice lockedInvoice = invoiceRepository.findLockedById(saved.getInvoice().getId()).orElse(null);
            if (lockedInvoice != null) {
                recomputeInvoiceSettlementWithIncome(lockedInvoice);
            }
        }
        ledgerService.recordAudit("INCOME_REVERSED", "INCOME", String.valueOf(saved.getId()), null,
                "{\"reason\":\"" + escapeJson(request.reason()) + "\"}", ipAddress);
        return toIncomeDto(saved);
    }

    @Override
    @Transactional(readOnly = true)
    public List<ExpenseCategoryEntity> listExpenseCategories() {
        return categoryRepository.findByActiveTrueOrderByIdAsc();
    }

    @Override
    @Transactional(readOnly = true)
    public List<ExpenseRecordDto> listExpenses(
            String search, String categoryCode, String status, LocalDate startDate, LocalDate endDate) {
        String needle = trimToNull(search);
        return expenseRepository.findAllByOrderByExpenseDateDescIdDesc().stream()
                .filter(e -> startDate == null || !e.getExpenseDate().isBefore(startDate))
                .filter(e -> endDate == null || !e.getExpenseDate().isAfter(endDate))
                .filter(e -> categoryCode == null || categoryCode.isBlank() || "ALL".equalsIgnoreCase(categoryCode)
                        || e.getCategoryCode().equalsIgnoreCase(categoryCode))
                .filter(e -> status == null || status.isBlank() || "ALL".equalsIgnoreCase(status)
                        || e.getApprovalStatus().name().equalsIgnoreCase(status)
                        || e.getPaymentStatus().name().equalsIgnoreCase(status))
                .filter(e -> {
                    if (needle == null) return true;
                    String q = needle.toLowerCase(Locale.ROOT);
                    return e.getTitle().toLowerCase(Locale.ROOT).contains(q)
                            || e.getExpenseNumber().toLowerCase(Locale.ROOT).contains(q)
                            || (e.getVendorName() != null && e.getVendorName().toLowerCase(Locale.ROOT).contains(q))
                            || (e.getProviderName() != null && e.getProviderName().toLowerCase(Locale.ROOT).contains(q));
                })
                .map(this::toExpenseDto)
                .toList();
    }

    @Override
    @Transactional
    public ExpenseRecordDto createExpense(ExpenseRecordUpsertRequest request, String ipAddress) {
        ExpenseRecord rec = new ExpenseRecord();
        rec.setExpenseNumber(CodeGenerator.nextPrefixedCode("EXP", expenseRepository.count() + 1L));
        rec.setCreatedBy(resolveActor());
        applyExpenseFields(rec, request);
        ExpenseRecord saved = expenseRepository.save(rec);

        if (Boolean.TRUE.equals(request.markApproved()) || Boolean.TRUE.equals(request.markPaid())) {
            saved = approveExpenseInternal(saved, ipAddress);
        }
        if (Boolean.TRUE.equals(request.markPaid())) {
            FinancialAccount payAcc = ledgerService.resolvePreferredCashAccount(
                    request.paymentMethod(), request.paymentAccountId());
            saved = payExpenseInternal(saved, payAcc,
                    request.paymentMethod() != null && !request.paymentMethod().isBlank()
                            ? request.paymentMethod() : "Bank Transfer",
                    saved.getAmount(), saved.getExpenseDate(), saved.getVendorInvoiceNo(), ipAddress);
        }

        return toExpenseDto(saved);
    }

    @Override
    @Transactional
    public ExpenseRecordDto updateDraftExpense(Long expenseId, ExpenseRecordUpsertRequest request, String ipAddress) {
        ExpenseRecord rec = findExpenseOrThrow(expenseId);
        if (rec.getApprovalStatus() != FinanceExpenseApprovalStatus.DRAFT) {
            throw new BusinessRuleException(
                    "POSTED_EXPENSE_IMMUTABLE",
                    "Only DRAFT expenses can be edited directly. Use Reversal for posted/approved expenses."
            );
        }
        applyExpenseFields(rec, request);
        ExpenseRecord saved = expenseRepository.save(rec);
        ledgerService.recordAudit("EXPENSE_DRAFT_UPDATED", "EXPENSE_RECORD", String.valueOf(saved.getId()),
                null, "{\"expenseNumber\":\"" + saved.getExpenseNumber() + "\"}", ipAddress);
        return toExpenseDto(saved);
    }

    @Override
    @Transactional
    public ExpenseRecordDto approveExpense(Long expenseId, String ipAddress) {
        ExpenseRecord rec = findExpenseOrThrow(expenseId);
        if (rec.getApprovalStatus() == FinanceExpenseApprovalStatus.REVERSED) {
            throw new BusinessRuleException("EXPENSE_REVERSED", "Reversed expenses cannot be approved.");
        }
        return toExpenseDto(approveExpenseInternal(rec, ipAddress));
    }

    @Override
    @Transactional
    public ExpenseRecordDto payExpense(Long expenseId, PayExpenseRequest request, String ipAddress) {
        ExpenseRecord rec = findExpenseOrThrow(expenseId);
        if (rec.getApprovalStatus() == FinanceExpenseApprovalStatus.REVERSED) {
            throw new BusinessRuleException("EXPENSE_REVERSED", "Reversed expenses cannot be paid.");
        }
        if (rec.getApprovalStatus() == FinanceExpenseApprovalStatus.DRAFT) {
            rec = approveExpenseInternal(rec, ipAddress);
        }
        BigDecimal remaining = rec.getAmount().subtract(rec.getPaidAmount());
        if (remaining.compareTo(BigDecimal.ZERO) <= 0) {
            throw new BusinessRuleException("EXPENSE_ALREADY_PAID", "Expense is already fully paid.");
        }
        BigDecimal payAmt = request.amount() != null
                ? request.amount().setScale(2, RoundingMode.HALF_UP)
                : remaining;
        if (payAmt.compareTo(remaining) > 0) {
            throw new BusinessRuleException("OVERPAYMENT_REJECTED", "Payment exceeds remaining payable balance.");
        }
        FinancialAccount payAccount = ledgerService.resolvePreferredCashAccount(
                request.paymentMethod(), request.paymentAccountId());
        FinancialAccount lockedPayAccount = accountRepository.findLockedById(payAccount.getId())
                .orElseThrow(() -> new ResourceNotFoundException("Payment account not found."));
        if (lockedPayAccount.getCurrentBalance().compareTo(payAmt) < 0) {
            throw new BusinessRuleException(
                    "INSUFFICIENT_ACCOUNT_BALANCE",
                    "Account '" + lockedPayAccount.getName() + "' has available balance "
                            + lockedPayAccount.getCurrentBalance() + ", which is less than " + payAmt + "."
            );
        }
        LocalDate payDate = request.paymentDate() != null ? request.paymentDate() : todayIst();
        return toExpenseDto(payExpenseInternal(
                rec, lockedPayAccount, request.paymentMethod().trim(), payAmt, payDate, request.referenceNumber(), ipAddress));
    }

    @Override
    @Transactional
    public ExpenseRecordDto reverseExpense(Long expenseId, ReversalRequest request, String ipAddress) {
        ExpenseRecord rec = findExpenseOrThrow(expenseId);
        if (rec.getApprovalStatus() == FinanceExpenseApprovalStatus.REVERSED) {
            throw new BusinessRuleException("ALREADY_REVERSED", "Expense is already reversed.");
        }
        if (rec.getPaymentTxnId() != null) {
            ledgerService.reverseTransaction(rec.getPaymentTxnId(), request.reason(), ipAddress);
        }
        if (rec.getAccrualTxnId() != null) {
            ledgerService.reverseTransaction(rec.getAccrualTxnId(), request.reason(), ipAddress);
        }
        rec.setApprovalStatus(FinanceExpenseApprovalStatus.REVERSED);
        rec.setPaymentStatus(FinanceExpensePaymentStatus.REVERSED);
        rec.setNotes((rec.getNotes() != null ? rec.getNotes() + "\n" : "") + "[REVERSED] " + request.reason());
        ExpenseRecord saved = expenseRepository.save(rec);
        ledgerService.recordAudit("EXPENSE_REVERSED", "EXPENSE_RECORD", String.valueOf(saved.getId()),
                null, "{\"reason\":\"" + escapeJson(request.reason()) + "\"}", ipAddress);
        return toExpenseDto(saved);
    }

    @Override
    @Transactional(readOnly = true)
    public InfrastructureOverviewDto getInfrastructureOverview() {
        List<ExpenseRecord> infraItems = expenseRepository.findAllByOrderByExpenseDateDescIdDesc().stream()
                .filter(e -> e.getApprovalStatus() != FinanceExpenseApprovalStatus.REVERSED)
                .filter(e -> INFRA_CODES.contains(e.getCategoryCode()) || SOFTWARE_CODES.contains(e.getCategoryCode()))
                .toList();

        LocalDate today = todayIst();
        LocalDate monthStart = today.withDayOfMonth(1);

        BigDecimal actualMonthlyOrCurrent = infraItems.stream()
                .filter(e -> e.getApprovalStatus() != FinanceExpenseApprovalStatus.DRAFT)
                .filter(e -> !e.getExpenseDate().isBefore(monthStart))
                .map(ExpenseRecord::getAmount)
                .reduce(BigDecimal.ZERO, BigDecimal::add);

        BigDecimal recurringMonthly = infraItems.stream()
                .filter(ExpenseRecord::isRecurring)
                .map(e -> {
                    String cycle = e.getRecurrenceCycle() != null && !e.getRecurrenceCycle().isBlank()
                            ? e.getRecurrenceCycle().trim().toUpperCase(Locale.ROOT)
                            : "MONTHLY";
                    if ("YEARLY".equals(cycle)) {
                        return e.getAmount().divide(BigDecimal.valueOf(12), 2, RoundingMode.HALF_UP);
                    }
                    if ("QUARTERLY".equals(cycle)) {
                        return e.getAmount().divide(BigDecimal.valueOf(3), 2, RoundingMode.HALF_UP);
                    }
                    return e.getAmount();
                })
                .reduce(BigDecimal.ZERO, BigDecimal::add);

        BigDecimal monthlyRunRate = recurringMonthly.compareTo(BigDecimal.ZERO) > 0
                ? recurringMonthly
                : actualMonthlyOrCurrent;
        BigDecimal annualProjected = monthlyRunRate.multiply(BigDecimal.valueOf(12)).setScale(2, RoundingMode.HALF_UP);

        BigDecimal actualTotal = infraItems.stream()
                .filter(e -> e.getApprovalStatus() != FinanceExpenseApprovalStatus.DRAFT)
                .map(ExpenseRecord::getAmount)
                .reduce(BigDecimal.ZERO, BigDecimal::add);

        BigDecimal infraBudget = budgetRepository.findByActiveTrueOrderByPeriodKeyDescIdDesc().stream()
                .filter(b -> b.getBudgetType() == FinanceBudgetType.INFRASTRUCTURE)
                .map(FinancialBudget::getAllocatedAmount)
                .reduce(BigDecimal.ZERO, BigDecimal::add);

        Map<String, BigDecimal> byProvider = new LinkedHashMap<>();
        for (ExpenseRecord e : infraItems) {
            if (e.getApprovalStatus() == FinanceExpenseApprovalStatus.DRAFT) continue;
            String provider = e.getProviderName() != null && !e.getProviderName().isBlank()
                    ? e.getProviderName()
                    : (e.getVendorName() != null && !e.getVendorName().isBlank() ? e.getVendorName() : e.getCategoryCode());
            byProvider.merge(provider, e.getAmount(), BigDecimal::add);
        }
        List<CategoryBreakdownDto> providerBreakdown = toBreakdownList(byProvider, actualTotal);

        List<ExpenseRecordDto> upcomingRenewals = infraItems.stream()
                .filter(e -> e.getNextRenewalDate() != null)
                .sorted(Comparator.comparing(ExpenseRecord::getNextRenewalDate))
                .map(this::toExpenseDto)
                .toList();

        return new InfrastructureOverviewDto(
                monthlyRunRate,
                annualProjected,
                actualTotal,
                infraBudget,
                providerBreakdown,
                upcomingRenewals,
                infraItems.stream().map(this::toExpenseDto).toList()
        );
    }

    @Override
    @Transactional(readOnly = true)
    public Map<String, Object> getPayrollDashboard(String payMonth) {
        String targetMonth = (payMonth != null && !payMonth.isBlank())
                ? payMonth.trim()
                : YearMonth.from(todayIst()).toString();

        List<PayrollRecord> records = payMonth != null && !payMonth.isBlank()
                ? payrollRepository.findByPayMonthOrderByIdDesc(targetMonth)
                : payrollRepository.findAllByOrderByPayMonthDescIdDesc();

        BigDecimal totalPending = records.stream()
                .filter(r -> r.getPaymentStatus() == PayrollPaymentStatus.PENDING)
                .map(PayrollRecord::getNetPay)
                .reduce(BigDecimal.ZERO, BigDecimal::add);
        BigDecimal totalPaid = records.stream()
                .filter(r -> r.getPaymentStatus() == PayrollPaymentStatus.PAID)
                .map(PayrollRecord::getNetPay)
                .reduce(BigDecimal.ZERO, BigDecimal::add);

        List<EmployeeCompensationDto> staffList = userRepository.findAll().stream()
                .filter(u -> u.getDeletedAt() == null)
                .filter(u -> u.getRoles().stream().anyMatch(r -> r.getCode() != RoleCode.CLIENT))
                .map(u -> {
                    EmployeeCompensation comp = compensationRepository.findByEmployeeId(u.getId()).orElse(null);
                    return new EmployeeCompensationDto(
                            u.getId(),
                            u.getFullName(),
                            u.getEmail(),
                            u.getDepartment(),
                            u.getJobTitle(),
                            comp != null ? comp.getBaseSalary() : BigDecimal.ZERO,
                            comp != null ? comp.getDefaultAllowances() : BigDecimal.ZERO,
                            comp != null ? comp.getDefaultDeductions() : BigDecimal.ZERO,
                            "INR",
                            comp != null ? comp.getEffectiveFrom() : null,
                            comp != null ? comp.getBankAccountMasked() : null
                    );
                })
                .toList();

        Map<String, Object> out = new LinkedHashMap<>();
        out.put("payMonth", targetMonth);
        out.put("totalPendingSalaries", totalPending);
        out.put("totalPaidSalaries", totalPaid);
        out.put("records", records.stream().map(this::toPayrollDto).toList());
        out.put("compensations", staffList);
        return out;
    }

    @Override
    @Transactional
    public EmployeeCompensationDto upsertCompensation(
            Long employeeId, EmployeeCompensationRequest request, String ipAddress) {
        User emp = userRepository.findByIdAndDeletedAtIsNull(employeeId)
                .orElseThrow(() -> new ResourceNotFoundException("Employee user not found."));
        EmployeeCompensation comp = compensationRepository.findByEmployeeId(employeeId)
                .orElseGet(EmployeeCompensation::new);
        comp.setEmployee(emp);
        comp.setBaseSalary(request.baseSalary().setScale(2, RoundingMode.HALF_UP));
        comp.setDefaultAllowances(request.defaultAllowances() != null
                ? request.defaultAllowances().setScale(2, RoundingMode.HALF_UP) : BigDecimal.ZERO);
        comp.setDefaultDeductions(request.defaultDeductions() != null
                ? request.defaultDeductions().setScale(2, RoundingMode.HALF_UP) : BigDecimal.ZERO);
        comp.setCurrency("INR");
        comp.setEffectiveFrom(request.effectiveFrom());
        comp.setBankAccountMasked(trimToNull(request.bankAccountMasked()));
        comp.setNotes(trimToNull(request.notes()));
        EmployeeCompensation saved = compensationRepository.save(comp);

        ledgerService.recordAudit("COMPENSATION_UPDATED", "EMPLOYEE_COMPENSATION", String.valueOf(saved.getId()),
                null, "{\"employeeId\":" + employeeId + ",\"baseSalary\":" + saved.getBaseSalary() + "}", ipAddress);

        return new EmployeeCompensationDto(
                emp.getId(), emp.getFullName(), emp.getEmail(), emp.getDepartment(), emp.getJobTitle(),
                saved.getBaseSalary(), saved.getDefaultAllowances(), saved.getDefaultDeductions(),
                saved.getCurrency(), saved.getEffectiveFrom(), saved.getBankAccountMasked()
        );
    }

    @Override
    @Transactional
    public PayrollEntryDto generatePayroll(GeneratePayrollRequest request, String ipAddress) {
        User emp = userRepository.findByIdAndDeletedAtIsNull(request.employeeId())
                .orElseThrow(() -> new ResourceNotFoundException("Employee user not found."));
        if (payrollRepository.findByEmployeeIdAndPayMonth(emp.getId(), request.payMonth()).isPresent()) {
            throw new BusinessRuleException(
                    "DUPLICATE_PAYROLL_MONTH",
                    "Payroll for " + emp.getFullName() + " for month " + request.payMonth() + " already exists."
            );
        }

        EmployeeCompensation comp = compensationRepository.findByEmployeeId(emp.getId()).orElse(null);
        BigDecimal base = comp != null ? comp.getBaseSalary() : BigDecimal.ZERO;
        BigDecimal allowances = request.allowances() != null
                ? request.allowances() : (comp != null ? comp.getDefaultAllowances() : BigDecimal.ZERO);
        BigDecimal bonus = request.bonus() != null ? request.bonus() : BigDecimal.ZERO;
        BigDecimal deductions = request.deductions() != null
                ? request.deductions() : (comp != null ? comp.getDefaultDeductions() : BigDecimal.ZERO);
        BigDecimal netPay = base.add(allowances).add(bonus).subtract(deductions).max(BigDecimal.ZERO)
                .setScale(2, RoundingMode.HALF_UP);
        if (netPay.compareTo(BigDecimal.ZERO) <= 0) {
            throw new BusinessRuleException("INVALID_PAYROLL_NET_PAY", "Net salary must be greater than zero. Set base salary first.");
        }

        Project project = request.projectId() != null
                ? projectRepository.findByIdAndDeletedAtIsNull(request.projectId())
                        .orElseThrow(() -> new ResourceNotFoundException("Project not found."))
                : null;

        PayrollRecord rec = new PayrollRecord();
        rec.setPayrollCode(CodeGenerator.nextPrefixedCode("PAYROLL", payrollRepository.count() + 1L));
        rec.setEmployee(emp);
        rec.setPayMonth(request.payMonth().trim());
        rec.setBaseSalary(base);
        rec.setBonus(bonus);
        rec.setAllowances(allowances);
        rec.setDeductions(deductions);
        rec.setNetPay(netPay);
        rec.setCurrency("INR");
        rec.setPaymentStatus(PayrollPaymentStatus.PENDING);
        rec.setProject(project);
        rec.setNotes(trimToNull(request.notes()));
        rec.setCreatedBy(resolveActor());
        PayrollRecord saved = payrollRepository.save(rec);

        // Accrue salary liability (DR 5200 Salary Expense / CR 2100 Salaries Payable); Cash stays unchanged until paid!
        FinancialAccount salExp = ledgerService.requireSystemAccount("5200");
        FinancialAccount salPayable = ledgerService.requireSystemAccount("2100");
        LocalDate periodEnd = YearMonth.parse(saved.getPayMonth()).atEndOfMonth();

        FinancialTransaction accrual = ledgerService.postJournal(
                LedgerTransactionType.PAYROLL_ACCRUAL,
                "EMPLOYEE_SALARIES",
                periodEnd,
                "PAYROLL",
                saved.getId(),
                salExp,
                null,
                "PAYROLL-ACCRUAL-" + saved.getId(),
                "Salary accrued for " + emp.getFullName() + " (" + saved.getPayMonth() + ")",
                List.of(
                        new JournalLine(salExp, EntryType.DEBIT, saved.getNetPay(), project, saved.getPayrollCode()),
                        new JournalLine(salPayable, EntryType.CREDIT, saved.getNetPay(), project, saved.getPayrollCode())
                ),
                ipAddress
        );
        saved.setAccrualTxnId(accrual.getId());
        return toPayrollDto(payrollRepository.save(saved));
    }

    @Override
    @Transactional
    public PayrollEntryDto payPayroll(Long payrollId, PayPayrollRequest request, String ipAddress) {
        PayrollRecord rec = payrollRepository.findLockedById(payrollId)
                .orElseThrow(() -> new ResourceNotFoundException("Payroll entry not found."));
        if (rec.getPaymentStatus() == PayrollPaymentStatus.PAID) {
            throw new BusinessRuleException("PAYROLL_ALREADY_PAID", "This salary entry has already been paid.");
        }
        if (rec.getPaymentStatus() == PayrollPaymentStatus.REVERSED) {
            throw new BusinessRuleException("PAYROLL_REVERSED", "Reversed payroll cannot be paid.");
        }

        FinancialAccount resolvedAcc = ledgerService.resolvePreferredCashAccount(
                request.paymentMethod(), request.paymentAccountId());
        FinancialAccount payAcc = accountRepository.findLockedById(resolvedAcc.getId())
                .orElseThrow(() -> new ResourceNotFoundException("Payment account not found."));
        if (payAcc.getCurrentBalance().compareTo(rec.getNetPay()) < 0) {
            throw new BusinessRuleException(
                    "INSUFFICIENT_ACCOUNT_BALANCE",
                    "Account '" + payAcc.getName() + "' has available balance "
                            + payAcc.getCurrentBalance() + ", which is less than salary payout " + rec.getNetPay() + "."
            );
        }
        FinancialAccount salPayable = ledgerService.requireSystemAccount("2100");
        LocalDate payDate = request.paymentDate() != null ? request.paymentDate() : todayIst();
        String idempRef = PaymentGatewayContext.getIdempotencyKey() != null
                ? "PAYROLL-PAY-" + PaymentGatewayContext.getIdempotencyKey()
                : "PAYROLL-PAY-" + rec.getId();

        FinancialTransaction payTxn = ledgerService.postJournal(
                LedgerTransactionType.PAYROLL_PAYMENT,
                "EMPLOYEE_SALARIES",
                payDate,
                "PAYROLL",
                rec.getId(),
                payAcc,
                request.paymentMethod().trim(),
                idempRef,
                "Salary disbursed to " + rec.getEmployee().getFullName() + " (" + rec.getPayMonth() + ")",
                List.of(
                        new JournalLine(salPayable, EntryType.DEBIT, rec.getNetPay(), rec.getProject(), rec.getPayrollCode()),
                        new JournalLine(payAcc, EntryType.CREDIT, rec.getNetPay(), rec.getProject(), rec.getPayrollCode())
                ),
                ipAddress
        );

        rec.setPaymentStatus(PayrollPaymentStatus.PAID);
        rec.setPaymentDate(payDate);
        rec.setPaymentAccount(payAcc);
        rec.setPaymentMethod(request.paymentMethod().trim());
        rec.setTransactionReference(trimToNull(request.transactionReference()));
        rec.setPaymentTxnId(payTxn.getId());
        return toPayrollDto(payrollRepository.save(rec));
    }

    @Override
    @Transactional(readOnly = true)
    public List<FinanceAccountDto> listAccounts() {
        return accountRepository.findByActiveTrueOrderByAccountCodeAsc().stream()
                .map(this::toAccountDto)
                .toList();
    }

    @Override
    @Transactional
    public FinanceAccountDto createAccount(FinancialAccountCreateRequest request, String ipAddress) {
        String code = request.accountCode().trim().toUpperCase(Locale.ROOT);
        if (accountRepository.findByAccountCode(code).isPresent()) {
            throw new BusinessRuleException("DUPLICATE_ACCOUNT_CODE", "Account code already exists: " + code);
        }
        String subtype = request.accountSubtype().trim().toUpperCase(Locale.ROOT);
        FinancialAccount acc = new FinancialAccount();
        acc.setAccountCode(code);
        acc.setName(request.name().trim());
        acc.setAccountClass(AccountClass.ASSET);
        acc.setAccountSubtype(subtype);
        acc.setCashAccount(true);
        acc.setCurrency("INR");
        acc.setInstitutionName(trimToNull(request.institutionName()));
        acc.setAccountLast4(trimToNull(request.accountLast4()));
        BigDecimal opening = request.openingBalance().setScale(2, RoundingMode.HALF_UP);
        acc.setOpeningBalance(opening);
        acc.setCurrentBalance(opening);
        acc.setSystemAccount(false);
        acc.setActive(true);
        acc.setNotes(trimToNull(request.notes()));
        FinancialAccount saved = accountRepository.save(acc);

        ledgerService.recordAudit("ACCOUNT_CREATED", "FINANCIAL_ACCOUNT", String.valueOf(saved.getId()),
                null, "{\"code\":\"" + code + "\",\"openingBalance\":" + opening + "}", ipAddress);
        return toAccountDto(saved);
    }

    @Override
    @Transactional
    public FinanceTransactionDto transferBetweenAccounts(AccountTransferRequest request, String ipAddress) {
        if (request.fromAccountId().equals(request.toAccountId())) {
            throw new BusinessRuleException("INVALID_TRANSFER", "Source and destination accounts must differ.");
        }
        List<FinancialAccount> lockedPair = accountRepository.findLockedByIdsOrderByIdAsc(
                List.of(request.fromAccountId(), request.toAccountId()));
        FinancialAccount fromAcc = lockedPair.stream()
                .filter(a -> a.getId().equals(request.fromAccountId()))
                .findFirst()
                .orElseThrow(() -> new ResourceNotFoundException("Source account not found."));
        FinancialAccount toAcc = lockedPair.stream()
                .filter(a -> a.getId().equals(request.toAccountId()))
                .findFirst()
                .orElseThrow(() -> new ResourceNotFoundException("Destination account not found."));
        if (!fromAcc.isCashAccount() || !toAcc.isCashAccount()) {
            throw new BusinessRuleException("INVALID_TRANSFER_ACCOUNT", "Transfers are only allowed between cash/bank/clearing accounts.");
        }
        BigDecimal amt = request.amount().setScale(2, RoundingMode.HALF_UP);
        if (fromAcc.getCurrentBalance().compareTo(amt) < 0) {
            throw new BusinessRuleException(
                    "INSUFFICIENT_ACCOUNT_BALANCE",
                    "Source account '" + fromAcc.getName() + "' has available balance "
                            + fromAcc.getCurrentBalance() + ", which is less than transfer amount " + amt + "."
            );
        }
        LocalDate date = request.transferDate() != null ? request.transferDate() : todayIst();
        String desc = trimToNull(request.description()) != null
                ? request.description().trim()
                : "Transfer from " + fromAcc.getName() + " to " + toAcc.getName();
        String idempRef = PaymentGatewayContext.getIdempotencyKey() != null
                ? "XFER-" + PaymentGatewayContext.getIdempotencyKey()
                : "XFER-" + UUID.randomUUID();

        FinancialTransaction txn = ledgerService.postJournal(
                LedgerTransactionType.TRANSFER,
                "ACCOUNT_TRANSFER",
                date,
                "TRANSFER",
                null,
                fromAcc,
                "Internal Transfer",
                idempRef,
                desc,
                List.of(
                        new JournalLine(toAcc, EntryType.DEBIT, amt, null, "Transfer In"),
                        new JournalLine(fromAcc, EntryType.CREDIT, amt, null, "Transfer Out")
                ),
                ipAddress
        );
        return toTxnDto(txn);
    }

    @Override
    @Transactional
    public FinancialReconciliation reconcileAccount(
            Long accountId, ReconcileAccountRequest request, String ipAddress) {
        FinancialAccount account = accountRepository.findById(accountId)
                .orElseThrow(() -> new ResourceNotFoundException("Account not found."));
        BigDecimal stmtBal = request.statementBalance().setScale(2, RoundingMode.HALF_UP);
        BigDecimal variance = stmtBal.subtract(account.getCurrentBalance());

        FinancialReconciliation rec = new FinancialReconciliation();
        rec.setAccount(account);
        rec.setStatementDate(request.statementDate());
        rec.setStatementBalance(stmtBal);
        rec.setBookBalance(account.getCurrentBalance());
        rec.setVarianceAmount(variance);
        rec.setStatus(variance.compareTo(BigDecimal.ZERO) == 0 ? "RECONCILED" : "VARIANCE_DETECTED");
        rec.setNotes(trimToNull(request.notes()));
        rec.setReconciledBy(resolveActor());
        FinancialReconciliation saved = reconciliationRepository.save(rec);

        ledgerService.recordAudit("ACCOUNT_RECONCILED", "FINANCIAL_RECONCILIATION", String.valueOf(saved.getId()),
                null, "{\"accountId\":" + accountId + ",\"variance\":" + variance + "}", ipAddress);
        return saved;
    }

    @Override
    @Transactional(readOnly = true)
    public List<FinanceTransactionDto> listAccountTransactions(Long accountId) {
        Map<Long, FinancialTransaction> merged = new LinkedHashMap<>();
        transactionRepository.findByPrimaryAccountIdOrderByTransactionDateDescIdDesc(accountId)
                .forEach(t -> merged.put(t.getId(), t));
        entryRepository.findByAccountIdOrderByIdDesc(accountId).stream()
                .map(com.friendship.modules.finance.entity.FinancialEntry::getTransaction)
                .filter(t -> t != null)
                .forEach(t -> merged.putIfAbsent(t.getId(), t));
        return merged.values().stream()
                .sorted(Comparator.comparing(FinancialTransaction::getTransactionDate).reversed()
                        .thenComparing(FinancialTransaction::getId, Comparator.reverseOrder()))
                .map(this::toTxnDto)
                .toList();
    }

    @Override
    @Transactional(readOnly = true)
    public Map<String, Object> getCashFlowStatement(String period, LocalDate startDate, LocalDate endDate) {
        DateRange range = resolveDateRange(period, startDate, endDate);
        List<FinancialTransaction> txns = transactionRepository
                .findByTransactionDateBetweenOrderByTransactionDateDescIdDesc(range.start(), range.end())
                .stream()
                .filter(t -> !"REVERSED".equalsIgnoreCase(t.getStatus()))
                .toList();

        BigDecimal cashInflows = txns.stream()
                .filter(t -> t.getTransactionType() == LedgerTransactionType.CASH_RECEIPT)
                .map(FinancialTransaction::getAmount)
                .reduce(BigDecimal.ZERO, BigDecimal::add);

        BigDecimal refundOutflows = txns.stream()
                .filter(t -> t.getTransactionType() == LedgerTransactionType.REFUND)
                .map(FinancialTransaction::getAmount)
                .reduce(BigDecimal.ZERO, BigDecimal::add);

        BigDecimal expenseOutflows = txns.stream()
                .filter(t -> t.getTransactionType() == LedgerTransactionType.EXPENSE_PAYMENT)
                .map(FinancialTransaction::getAmount)
                .reduce(BigDecimal.ZERO, BigDecimal::add);

        BigDecimal payrollOutflows = txns.stream()
                .filter(t -> t.getTransactionType() == LedgerTransactionType.PAYROLL_PAYMENT)
                .map(FinancialTransaction::getAmount)
                .reduce(BigDecimal.ZERO, BigDecimal::add);

        BigDecimal totalOutflows = refundOutflows.add(expenseOutflows).add(payrollOutflows);
        BigDecimal netCashFlow = cashInflows.subtract(totalOutflows);
        BigDecimal currentCashBalance = accountRepository.findByCashAccountTrueAndActiveTrueOrderByAccountCodeAsc()
                .stream().map(FinancialAccount::getCurrentBalance).reduce(BigDecimal.ZERO, BigDecimal::add);

        Map<String, Object> out = new LinkedHashMap<>();
        out.put("period", range.period());
        out.put("startDate", range.start());
        out.put("endDate", range.end());
        out.put("cashInflows", cashInflows);
        out.put("refundOutflows", refundOutflows);
        out.put("expenseOutflows", expenseOutflows);
        out.put("payrollOutflows", payrollOutflows);
        out.put("totalOutflows", totalOutflows);
        out.put("netCashFlow", netCashFlow);
        out.put("closingAvailableCashBalance", currentCashBalance);
        out.put("monthlySeries", buildMonthlyTrend(range.end()));
        return out;
    }

    @Override
    @Transactional(readOnly = true)
    public Map<String, Object> getProfitAndLossStatement(String period, LocalDate startDate, LocalDate endDate) {
        DateRange range = resolveDateRange(period, startDate, endDate);
        FinanceKpisDto k = computeKpis(range.start(), range.end());
        Map<String, Object> out = new LinkedHashMap<>();
        out.put("period", range.period());
        out.put("startDate", range.start());
        out.put("endDate", range.end());
        out.put("recognizedRevenue", k.totalRevenue());
        out.put("infrastructureExpenses", k.infrastructureExpenses());
        out.put("employeeSalaryExpenses", k.employeeSalaryExpenses());
        out.put("softwareToolsExpenses", k.softwareToolsExpenses());
        out.put("operationalExpenses", k.operationalExpenses());
        out.put("totalExpenses", k.totalExpenses());
        out.put("netProfit", k.netProfit());
        out.put("netLoss", k.netLoss());
        out.put("signedNetProfitLoss", k.signedNetProfitLoss());
        out.put("actualCashBalance", k.actualAvailableBalance());
        out.put("expenseBreakdown", buildExpenseBreakdown(range.start(), range.end(), false));
        return out;
    }

    @Override
    @Transactional(readOnly = true)
    public List<ProjectProfitabilityDto> listProjectProfitability() {
        List<Project> projects = projectRepository.findAll().stream()
                .filter(p -> p.getDeletedAt() == null)
                .toList();
        return projects.stream().map(this::computeProjectProfitability).toList();
    }

    @Override
    @Transactional(readOnly = true)
    public ProjectProfitabilityDto getProjectProfitabilityDetail(Long projectId) {
        Project project = projectRepository.findByIdAndDeletedAtIsNull(projectId)
                .orElseThrow(() -> new ResourceNotFoundException("Project not found."));
        return computeProjectProfitability(project);
    }

    @Override
    @Transactional(readOnly = true)
    public List<BudgetStatusDto> listBudgets() {
        return budgetRepository.findByActiveTrueOrderByPeriodKeyDescIdDesc().stream()
                .map(this::toBudgetDto)
                .toList();
    }

    @Override
    @Transactional
    public BudgetStatusDto createBudget(FinancialBudgetUpsertRequest request, String ipAddress) {
        FinancialBudget budget = new FinancialBudget();
        budget.setBudgetCode(CodeGenerator.nextPrefixedCode("BUD", budgetRepository.count() + 1L));
        budget.setCreatedBy(resolveActor());
        applyBudgetFields(budget, request);
        FinancialBudget saved = budgetRepository.save(budget);
        ledgerService.recordAudit("BUDGET_CREATED", "FINANCIAL_BUDGET", String.valueOf(saved.getId()),
                null, "{\"budgetCode\":\"" + saved.getBudgetCode() + "\",\"amount\":" + saved.getAllocatedAmount() + "}", ipAddress);
        return toBudgetDto(saved);
    }

    @Override
    @Transactional
    public BudgetStatusDto updateBudget(Long budgetId, FinancialBudgetUpsertRequest request, String ipAddress) {
        FinancialBudget budget = budgetRepository.findById(budgetId)
                .orElseThrow(() -> new ResourceNotFoundException("Budget not found."));
        applyBudgetFields(budget, request);
        FinancialBudget saved = budgetRepository.save(budget);
        ledgerService.recordAudit("BUDGET_UPDATED", "FINANCIAL_BUDGET", String.valueOf(saved.getId()),
                null, "{\"budgetCode\":\"" + saved.getBudgetCode() + "\",\"amount\":" + saved.getAllocatedAmount() + "}", ipAddress);
        return toBudgetDto(saved);
    }

    @Override
    @Transactional(readOnly = true)
    public List<FinanceTransactionDto> listLedgerTransactions(LocalDate startDate, LocalDate endDate, String type) {
        List<FinancialTransaction> list = (startDate != null && endDate != null)
                ? transactionRepository.findByTransactionDateBetweenOrderByTransactionDateDescIdDesc(startDate, endDate)
                : transactionRepository.findTop100ByOrderByTransactionDateDescIdDesc();
        return list.stream()
                .filter(t -> type == null || type.isBlank() || "ALL".equalsIgnoreCase(type)
                        || t.getTransactionType().name().equalsIgnoreCase(type))
                .map(this::toTxnDto)
                .toList();
    }

    @Override
    @Transactional(readOnly = true)
    public FinanceReportResponse generateReport(String reportType, String period, LocalDate startDate, LocalDate endDate) {
        String key = (reportType != null && !reportType.isBlank())
                ? reportType.trim().toUpperCase(Locale.ROOT)
                : "PROFIT_LOSS";
        DateRange range = resolveDateRange(period, startDate, endDate);
        FinanceKpisDto summary = computeKpis(range.start(), range.end());

        List<String> columns;
        List<List<String>> rows = new ArrayList<>();
        String title;

        switch (key) {
            case "INCOME_STATEMENT" -> {
                title = "Income Statement";
                columns = List.of("Income #", "Date", "Title", "Source", "Client", "Method", "Status", "Amount (INR)");
                for (IncomeRecord r : incomeRepository.findByIncomeDateBetweenOrderByIncomeDateDescIdDesc(range.start(), range.end())) {
                    rows.add(List.of(r.getIncomeNumber(), r.getIncomeDate().toString(), r.getTitle(),
                            r.getSourceType().name(), r.getOrganization() != null ? r.getOrganization().getName() : "—",
                            r.getPaymentMethod(), r.getStatus().name(), fmt(r.getAmount().subtract(r.getRefundedAmount()))));
                }
            }
            case "EXPENSE_STATEMENT", "INFRASTRUCTURE_EXPENSE" -> {
                boolean infraOnly = "INFRASTRUCTURE_EXPENSE".equals(key);
                title = infraOnly ? "Infrastructure Expense Report" : "Expense Statement";
                columns = List.of("Expense #", "Date", "Category", "Title", "Vendor / Provider", "Approval", "Payment", "Amount (INR)");
                for (ExpenseRecord e : expenseRepository.findByExpenseDateBetweenOrderByExpenseDateDescIdDesc(range.start(), range.end())) {
                    if (infraOnly && !INFRA_CODES.contains(e.getCategoryCode()) && !SOFTWARE_CODES.contains(e.getCategoryCode())) continue;
                    rows.add(List.of(e.getExpenseNumber(), e.getExpenseDate().toString(), e.getCategoryCode(), e.getTitle(),
                            e.getVendorName() != null ? e.getVendorName() : (e.getProviderName() != null ? e.getProviderName() : "—"),
                            e.getApprovalStatus().name(), e.getPaymentStatus().name(), fmt(e.getAmount())));
                }
            }
            case "EMPLOYEE_SALARY" -> {
                title = "Employee Salary Report";
                columns = List.of("Payroll #", "Month", "Employee", "Base", "Bonus", "Allowances", "Deductions", "Net Pay", "Status");
                for (PayrollRecord p : payrollRepository.findAllByOrderByPayMonthDescIdDesc()) {
                    rows.add(List.of(p.getPayrollCode(), p.getPayMonth(), p.getEmployee().getFullName(),
                            fmt(p.getBaseSalary()), fmt(p.getBonus()), fmt(p.getAllowances()),
                            fmt(p.getDeductions()), fmt(p.getNetPay()), p.getPaymentStatus().name()));
                }
            }
            case "PROJECT_PROFITABILITY" -> {
                title = "Project Profitability Report";
                columns = List.of("Code", "Project", "Client", "Contract", "Received", "Pending", "Total Cost", "Profit / Loss", "Margin %");
                for (ProjectProfitabilityDto p : listProjectProfitability()) {
                    rows.add(List.of(p.projectCode(), p.projectName(), p.clientName(),
                            fmt(p.contractValue()), fmt(p.totalPaymentsReceived()), fmt(p.pendingClientPayments()),
                            fmt(p.totalProjectCost()), fmt(p.profitOrLoss()), String.valueOf(p.profitMarginPercent())));
                }
            }
            case "OUTSTANDING_RECEIVABLES" -> {
                title = "Outstanding Receivables Report";
                columns = List.of("Invoice #", "Client", "Issue Date", "Due Date", "Total", "Paid", "Balance Due", "Status");
                for (Invoice inv : invoiceRepository.findAll()) {
                    if (inv.getBalanceDue() != null && inv.getBalanceDue().compareTo(BigDecimal.ZERO) > 0
                            && inv.getPaymentStatus() != PaymentStatus.DRAFT
                            && inv.getPaymentStatus() != PaymentStatus.VOID) {
                        rows.add(List.of(inv.getInvoiceNumber(),
                                inv.getOrganization() != null ? inv.getOrganization().getName() : "—",
                                inv.getIssueDate().toString(), inv.getDueDate().toString(),
                                fmt(inv.getGrandTotal()), fmt(inv.getPaidAmount()), fmt(inv.getBalanceDue()),
                                inv.getPaymentStatus().name()));
                    }
                }
            }
            case "OUTSTANDING_PAYABLES" -> {
                title = "Outstanding Payables Report";
                columns = List.of("Reference #", "Type", "Vendor / Employee", "Date", "Total", "Paid", "Balance Unpaid");
                for (ExpenseRecord e : expenseRepository.findAllByOrderByExpenseDateDescIdDesc()) {
                    BigDecimal rem = e.getAmount().subtract(e.getPaidAmount());
                    if (e.getApprovalStatus() != FinanceExpenseApprovalStatus.REVERSED && rem.compareTo(BigDecimal.ZERO) > 0) {
                        rows.add(List.of(e.getExpenseNumber(), e.getCategoryCode(),
                                e.getVendorName() != null ? e.getVendorName() : "—",
                                e.getExpenseDate().toString(), fmt(e.getAmount()), fmt(e.getPaidAmount()), fmt(rem)));
                    }
                }
                for (PayrollRecord p : payrollRepository.findAllByOrderByPayMonthDescIdDesc()) {
                    if (p.getPaymentStatus() == PayrollPaymentStatus.PENDING) {
                        rows.add(List.of(p.getPayrollCode(), "SALARY", p.getEmployee().getFullName(),
                                p.getPayMonth(), fmt(p.getNetPay()), "0.00", fmt(p.getNetPay())));
                    }
                }
            }
            case "BUDGET_VS_ACTUAL" -> {
                title = "Budget vs Actual Report";
                columns = List.of("Budget #", "Name", "Type", "Period", "Allocated", "Spent", "Remaining", "Utilized %", "Status");
                for (BudgetStatusDto b : listBudgets()) {
                    rows.add(List.of(b.budgetCode(), b.name(), b.budgetType(), b.periodKey(),
                            fmt(b.allocatedAmount()), fmt(b.actualSpent()), fmt(b.remainingAmount()),
                            b.utilizedPercent() + "%", b.overspent() ? "OVERSPENT" : (b.warningTriggered() ? "WARNING" : "ON_TRACK")));
                }
            }
            case "CASH_FLOW" -> {
                title = "Cash Flow Statement";
                Map<String, Object> cf = getCashFlowStatement(range.period(), range.start(), range.end());
                columns = List.of("Component", "Amount (INR)");
                rows.add(List.of("Actual Cash Inflows", fmt((BigDecimal) cf.get("cashInflows"))));
                rows.add(List.of("Refund Outflows", fmt((BigDecimal) cf.get("refundOutflows"))));
                rows.add(List.of("Expense Payments Outflows", fmt((BigDecimal) cf.get("expenseOutflows"))));
                rows.add(List.of("Payroll Disbursements", fmt((BigDecimal) cf.get("payrollOutflows"))));
                rows.add(List.of("Net Cash Flow", fmt((BigDecimal) cf.get("netCashFlow"))));
                rows.add(List.of("Closing Available Cash Balance", fmt((BigDecimal) cf.get("closingAvailableCashBalance"))));
            }
            case "TRANSACTION_HISTORY" -> {
                title = "Transaction History Report";
                columns = List.of("Txn #", "Date", "Type", "Category", "Description", "Status", "Amount (INR)");
                for (FinancialTransaction t : transactionRepository
                        .findByTransactionDateBetweenOrderByTransactionDateDescIdDesc(range.start(), range.end())) {
                    rows.add(List.of(t.getTransactionNumber(), t.getTransactionDate().toString(),
                            t.getTransactionType().name(), t.getCategory(), t.getDescription(),
                            t.getStatus(), fmt(t.getAmount())));
                }
            }
            default -> {
                title = switch (key) {
                    case "DAILY" -> "Daily Financial Report";
                    case "WEEKLY" -> "Weekly Financial Report";
                    case "MONTHLY" -> "Monthly Financial Report";
                    case "QUARTERLY" -> "Quarterly Financial Report";
                    case "YEARLY" -> "Yearly Financial Report";
                    default -> "Profit & Loss Statement";
                };
                columns = List.of("Financial Metric", "Amount (INR)");
                rows.add(List.of("Recognized Revenue", fmt(summary.totalRevenue())));
                rows.add(List.of("Actual Money Received", fmt(summary.totalMoneyReceived())));
                rows.add(List.of("Infrastructure & Cloud Expenses", fmt(summary.infrastructureExpenses())));
                rows.add(List.of("Employee Salary Expenses", fmt(summary.employeeSalaryExpenses())));
                rows.add(List.of("Software & Tools Expenses", fmt(summary.softwareToolsExpenses())));
                rows.add(List.of("Operational Expenses", fmt(summary.operationalExpenses())));
                rows.add(List.of("Total Recognized Expenses", fmt(summary.totalExpenses())));
                rows.add(List.of("Net Profit / Loss", fmt(summary.signedNetProfitLoss())));
                rows.add(List.of("Actual Available Cash Balance", fmt(summary.actualAvailableBalance())));
                rows.add(List.of("Pending Client Receivables", fmt(summary.pendingReceivables())));
                rows.add(List.of("Outstanding Payables", fmt(summary.outstandingPayables())));
            }
        }

        return new FinanceReportResponse(
                key,
                title,
                range.period(),
                range.start(),
                range.end(),
                summary,
                columns,
                rows,
                Map.of("rowCount", rows.size())
        );
    }

    @Override
    @Transactional(readOnly = true)
    public List<FinanceAuditDto> listAuditLogs() {
        return auditLogRepository.findTop200ByOrderByCreatedAtDescIdDesc().stream()
                .map(l -> new FinanceAuditDto(
                        l.getId(),
                        l.getActorUser() != null ? l.getActorUser().getFullName() : "System",
                        l.getAction(),
                        l.getEntityType(),
                        l.getEntityId(),
                        l.getBeforeJson(),
                        l.getAfterJson(),
                        l.getIpAddress(),
                        l.getCreatedAt()
                ))
                .toList();
    }

    @Override
    @Transactional
    public FinancialAttachment uploadAttachment(String entityType, Long entityId, MultipartFile file, String ipAddress) {
        ValidatedUpload validated = FileUploadSecurity.validateUpload(
                file, FileUploadSecurity.FINANCE_ALLOWED_EXTENSIONS, FileUploadSecurity.FINANCE_MAX_BYTES);

        Path uploadRoot = Path.of(appProperties.getStorage().getDocumentsDir(), "finance")
                .toAbsolutePath().normalize();
        try {
            Files.createDirectories(uploadRoot);
            String storedName = UUID.randomUUID() + "-" + validated.safeFileName();
            Path destination = uploadRoot.resolve(storedName).normalize();
            if (!destination.startsWith(uploadRoot)) {
                throw new BusinessRuleException("INVALID_PATH", "Invalid attachment path.");
            }
            file.transferTo(destination);

            FinancialAttachment att = new FinancialAttachment();
            att.setEntityType(entityType.trim().toUpperCase(Locale.ROOT));
            att.setEntityId(entityId);
            att.setFileName(validated.safeFileName());
            att.setContentType(validated.safeContentType());
            att.setFileSize(file.getSize());
            att.setStoragePath(destination.toString());
            att.setUploadedBy(resolveActor());
            FinancialAttachment saved = attachmentRepository.save(att);

            ledgerService.recordAudit("ATTACHMENT_UPLOADED", saved.getEntityType(), String.valueOf(entityId),
                    null, "{\"fileName\":\"" + escapeJson(validated.safeFileName()) + "\"}", ipAddress);
            return saved;
        } catch (IOException ex) {
            throw new IllegalStateException("Unable to store finance attachment.", ex);
        }
    }

    @Override
    @Transactional(readOnly = true)
    public List<FinancialAttachment> listAttachments(String entityType, Long entityId) {
        return attachmentRepository.findByEntityTypeAndEntityIdOrderByCreatedAtDesc(
                entityType.trim().toUpperCase(Locale.ROOT), entityId);
    }

    @Override
    @Transactional(readOnly = true)
    public FinancialAttachment getAttachment(Long attachmentId) {
        return attachmentRepository.findById(attachmentId)
                .orElseThrow(() -> new ResourceNotFoundException("Attachment not found."));
    }

    private FinanceKpisDto computeKpis(LocalDate start, LocalDate end) {
        List<Invoice> periodInvoices = invoiceRepository.findAll().stream()
                .filter(inv -> inv.getPaymentStatus() != PaymentStatus.DRAFT
                        && inv.getPaymentStatus() != PaymentStatus.VOID
                        && inv.getPaymentStatus() != PaymentStatus.CANCELLED)
                .filter(inv -> !inv.getIssueDate().isBefore(start) && !inv.getIssueDate().isAfter(end))
                .toList();

        BigDecimal invoiceRevenue = periodInvoices.stream()
                .map(Invoice::getGrandTotal)
                .reduce(BigDecimal.ZERO, BigDecimal::add);

        List<IncomeRecord> periodIncomes = incomeRepository.findByIncomeDateBetweenOrderByIncomeDateDescIdDesc(start, end);
        BigDecimal nonInvoiceRevenue = periodIncomes.stream()
                .filter(i -> i.getInvoice() == null)
                .filter(i -> i.getStatus() == IncomeStatus.PAID || i.getStatus() == IncomeStatus.PARTIALLY_PAID
                        || i.getStatus() == IncomeStatus.PARTIALLY_REFUNDED)
                .map(i -> i.getAmount().subtract(i.getRefundedAmount()))
                .reduce(BigDecimal.ZERO, BigDecimal::add);

        // Subtract gateway refunds against invoices in period from recognized revenue
        BigDecimal periodRefunds = periodIncomes.stream()
                .filter(i -> i.getInvoice() != null)
                .map(IncomeRecord::getRefundedAmount)
                .reduce(BigDecimal.ZERO, BigDecimal::add);

        BigDecimal totalRevenue = invoiceRevenue.add(nonInvoiceRevenue).subtract(periodRefunds).max(BigDecimal.ZERO);

        BigDecimal settledPaymentsReceived = paymentRepository.findAll().stream()
                .filter(p -> "SETTLED".equalsIgnoreCase(p.getStatus())
                        || "PARTIALLY_REFUNDED".equalsIgnoreCase(p.getStatus())
                        || "REFUNDED".equalsIgnoreCase(p.getStatus()))
                .filter(p -> p.getPaidAt() != null)
                .filter(p -> {
                    LocalDate d = p.getPaidAt().atZone(IST).toLocalDate();
                    return !d.isBefore(start) && !d.isAfter(end);
                })
                .map(p -> p.getAmount().subtract(p.getRefundedAmount() != null ? p.getRefundedAmount() : BigDecimal.ZERO))
                .reduce(BigDecimal.ZERO, BigDecimal::add);

        BigDecimal manualNonPaymentIncomeReceived = periodIncomes.stream()
                .filter(i -> i.getPayment() == null)
                .filter(i -> i.getStatus() == IncomeStatus.PAID || i.getStatus() == IncomeStatus.PARTIALLY_PAID
                        || i.getStatus() == IncomeStatus.PARTIALLY_REFUNDED)
                .map(i -> i.getAmount().subtract(i.getRefundedAmount()))
                .reduce(BigDecimal.ZERO, BigDecimal::add);

        BigDecimal totalMoneyReceived = settledPaymentsReceived.add(manualNonPaymentIncomeReceived).max(BigDecimal.ZERO);

        List<ExpenseRecord> periodExpenses = expenseRepository.findByExpenseDateBetweenOrderByExpenseDateDescIdDesc(start, end)
                .stream()
                .filter(e -> e.getApprovalStatus() != FinanceExpenseApprovalStatus.DRAFT
                        && e.getApprovalStatus() != FinanceExpenseApprovalStatus.REVERSED)
                .toList();

        BigDecimal infraExp = BigDecimal.ZERO;
        BigDecimal softwareExp = BigDecimal.ZERO;
        BigDecimal salaryExpenseItems = BigDecimal.ZERO;
        BigDecimal operationalExp = BigDecimal.ZERO;

        for (ExpenseRecord e : periodExpenses) {
            if (INFRA_CODES.contains(e.getCategoryCode())) {
                infraExp = infraExp.add(e.getAmount());
            } else if (SOFTWARE_CODES.contains(e.getCategoryCode())) {
                softwareExp = softwareExp.add(e.getAmount());
            } else if ("EMPLOYEE_SALARIES".equalsIgnoreCase(e.getCategoryCode())) {
                salaryExpenseItems = salaryExpenseItems.add(e.getAmount());
            } else {
                operationalExp = operationalExp.add(e.getAmount());
            }
        }

        BigDecimal payrollSalaryExp = payrollRepository.findAllByOrderByPayMonthDescIdDesc().stream()
                .filter(p -> p.getPaymentStatus() != PayrollPaymentStatus.REVERSED)
                .filter(p -> {
                    LocalDate pDate = p.getPaymentDate() != null
                            ? p.getPaymentDate()
                            : YearMonth.parse(p.getPayMonth()).atEndOfMonth();
                    return !pDate.isBefore(start) && !pDate.isAfter(end);
                })
                .map(PayrollRecord::getNetPay)
                .reduce(BigDecimal.ZERO, BigDecimal::add);

        BigDecimal totalSalaryExp = payrollSalaryExp.add(salaryExpenseItems);
        BigDecimal totalExpenses = infraExp.add(softwareExp).add(totalSalaryExp).add(operationalExp);

        BigDecimal availableCash = accountRepository.findByCashAccountTrueAndActiveTrueOrderByAccountCodeAsc().stream()
                .map(FinancialAccount::getCurrentBalance)
                .reduce(BigDecimal.ZERO, BigDecimal::add);

        BigDecimal pendingReceivables = invoiceRepository.findAll().stream()
                .filter(inv -> inv.getPaymentStatus() != PaymentStatus.DRAFT
                        && inv.getPaymentStatus() != PaymentStatus.VOID
                        && inv.getPaymentStatus() != PaymentStatus.CANCELLED)
                .map(inv -> inv.getBalanceDue() != null ? inv.getBalanceDue() : BigDecimal.ZERO)
                .reduce(BigDecimal.ZERO, BigDecimal::add);

        BigDecimal unpaidExpenses = expenseRepository.findAllByOrderByExpenseDateDescIdDesc().stream()
                .filter(e -> e.getApprovalStatus() != FinanceExpenseApprovalStatus.REVERSED)
                .filter(e -> e.getPaymentStatus() != FinanceExpensePaymentStatus.PAID)
                .map(e -> e.getAmount().subtract(e.getPaidAmount()).max(BigDecimal.ZERO))
                .reduce(BigDecimal.ZERO, BigDecimal::add);
        BigDecimal unpaidPayroll = payrollRepository.findAllByOrderByPayMonthDescIdDesc().stream()
                .filter(p -> p.getPaymentStatus() == PayrollPaymentStatus.PENDING)
                .map(PayrollRecord::getNetPay)
                .reduce(BigDecimal.ZERO, BigDecimal::add);
        BigDecimal outstandingPayables = unpaidExpenses.add(unpaidPayroll);

        BigDecimal signedNet = totalRevenue.subtract(totalExpenses);
        BigDecimal netProfit = signedNet.compareTo(BigDecimal.ZERO) > 0 ? signedNet : BigDecimal.ZERO;
        BigDecimal netLoss = signedNet.compareTo(BigDecimal.ZERO) < 0 ? signedNet.abs() : BigDecimal.ZERO;

        return new FinanceKpisDto(
                totalRevenue,
                totalMoneyReceived,
                totalExpenses,
                infraExp,
                totalSalaryExp,
                softwareExp,
                operationalExp,
                availableCash,
                pendingReceivables,
                outstandingPayables,
                netProfit,
                netLoss,
                signedNet,
                "INR"
        );
    }

    private List<SeriesPointDto> buildMonthlyTrend(LocalDate anchor) {
        List<SeriesPointDto> series = new ArrayList<>();
        DateTimeFormatter lblFmt = DateTimeFormatter.ofPattern("MMM yy", Locale.ENGLISH);
        YearMonth endYm = YearMonth.from(anchor);
        for (int i = 5; i >= 0; i--) {
            YearMonth ym = endYm.minusMonths(i);
            FinanceKpisDto k = computeKpis(ym.atDay(1), ym.atEndOfMonth());
            BigDecimal expenseCashOut = expenseRepository.findByExpenseDateBetweenOrderByExpenseDateDescIdDesc(ym.atDay(1), ym.atEndOfMonth())
                    .stream().filter(e -> e.getApprovalStatus() != FinanceExpenseApprovalStatus.REVERSED)
                    .map(ExpenseRecord::getPaidAmount).reduce(BigDecimal.ZERO, BigDecimal::add);
            BigDecimal payrollCashOut = payrollRepository.findAllByOrderByPayMonthDescIdDesc().stream()
                    .filter(p -> p.getPaymentStatus() == PayrollPaymentStatus.PAID && p.getPaymentDate() != null)
                    .filter(p -> !p.getPaymentDate().isBefore(ym.atDay(1)) && !p.getPaymentDate().isAfter(ym.atEndOfMonth()))
                    .map(PayrollRecord::getNetPay)
                    .reduce(BigDecimal.ZERO, BigDecimal::add);
            BigDecimal cashOut = expenseCashOut.add(payrollCashOut);
            series.add(new SeriesPointDto(
                    ym.atDay(1).format(lblFmt),
                    k.totalRevenue(),
                    k.totalExpenses(),
                    k.totalMoneyReceived(),
                    cashOut,
                    k.signedNetProfitLoss()
            ));
        }
        return series;
    }

    private List<CategoryBreakdownDto> buildExpenseBreakdown(LocalDate start, LocalDate end, boolean infraOnly) {
        List<ExpenseRecord> items = expenseRepository.findByExpenseDateBetweenOrderByExpenseDateDescIdDesc(start, end)
                .stream()
                .filter(e -> e.getApprovalStatus() != FinanceExpenseApprovalStatus.DRAFT
                        && e.getApprovalStatus() != FinanceExpenseApprovalStatus.REVERSED)
                .filter(e -> !infraOnly || INFRA_CODES.contains(e.getCategoryCode()) || SOFTWARE_CODES.contains(e.getCategoryCode()))
                .toList();

        Map<String, BigDecimal> grouped = new LinkedHashMap<>();
        BigDecimal total = BigDecimal.ZERO;
        for (ExpenseRecord e : items) {
            grouped.merge(e.getCategoryCode(), e.getAmount(), BigDecimal::add);
            total = total.add(e.getAmount());
        }
        return toBreakdownList(grouped, total);
    }

    private List<CategoryBreakdownDto> toBreakdownList(Map<String, BigDecimal> map, BigDecimal total) {
        return map.entrySet().stream()
                .sorted(Map.Entry.<String, BigDecimal>comparingByValue().reversed())
                .map(entry -> {
                    double pct = total.compareTo(BigDecimal.ZERO) > 0
                            ? entry.getValue().multiply(BigDecimal.valueOf(100))
                                    .divide(total, 1, RoundingMode.HALF_UP).doubleValue()
                            : 0.0;
                    return new CategoryBreakdownDto(entry.getKey(), entry.getKey().replace('_', ' '), entry.getValue(), pct);
                })
                .toList();
    }

    private ProjectProfitabilityDto computeProjectProfitability(Project project) {
        BigDecimal contractValue = project.getBudgetAmount() != null ? project.getBudgetAmount() : BigDecimal.ZERO;
        ProjectPaymentSummary paymentSummary = projectPaymentSummaryHelper.summarizeForProject(project);

        List<IncomeRecord> projectIncomes = incomeRepository.findAllByOrderByIncomeDateDescIdDesc().stream()
                .filter(i -> i.getProject() != null && i.getProject().getId().equals(project.getId()))
                .toList();

        BigDecimal incomeAdvanceReceived = projectIncomes.stream()
                .filter(i -> i.getSourceType() == IncomeSourceType.ADVANCE)
                .filter(i -> i.getStatus() == IncomeStatus.PAID || i.getStatus() == IncomeStatus.PARTIALLY_PAID)
                .map(i -> i.getAmount().subtract(i.getRefundedAmount()))
                .reduce(BigDecimal.ZERO, BigDecimal::add);

        BigDecimal incomeTotalReceived = projectIncomes.stream()
                .filter(i -> i.getStatus() == IncomeStatus.PAID || i.getStatus() == IncomeStatus.PARTIALLY_PAID
                        || i.getStatus() == IncomeStatus.PARTIALLY_REFUNDED)
                .map(i -> i.getAmount().subtract(i.getRefundedAmount()))
                .reduce(BigDecimal.ZERO, BigDecimal::add);

        BigDecimal advanceReceived = incomeAdvanceReceived.max(paymentSummary.advancePaidAmount());
        BigDecimal totalPaymentsReceived = incomeTotalReceived.max(paymentSummary.paidAmount());

        BigDecimal invoicePending = invoiceRepository.findAll().stream()
                .filter(inv -> inv.getProject() != null && inv.getProject().getId().equals(project.getId()))
                .filter(inv -> inv.getPaymentStatus() != PaymentStatus.DRAFT
                        && inv.getPaymentStatus() != PaymentStatus.VOID
                        && inv.getPaymentStatus() != PaymentStatus.CANCELLED)
                .map(inv -> inv.getBalanceDue() != null ? inv.getBalanceDue() : BigDecimal.ZERO)
                .reduce(BigDecimal.ZERO, BigDecimal::add);
        BigDecimal pendingClientPayments = invoicePending.compareTo(BigDecimal.ZERO) > 0
                ? invoicePending
                : (contractValue.compareTo(BigDecimal.ZERO) > 0
                        ? contractValue.subtract(totalPaymentsReceived).max(BigDecimal.ZERO)
                        : BigDecimal.ZERO);

        List<ExpenseRecord> projectExpenses = expenseRepository.findAllByOrderByExpenseDateDescIdDesc().stream()
                .filter(e -> e.getProject() != null && e.getProject().getId().equals(project.getId()))
                .filter(e -> e.getApprovalStatus() != FinanceExpenseApprovalStatus.DRAFT
                        && e.getApprovalStatus() != FinanceExpenseApprovalStatus.REVERSED)
                .toList();

        BigDecimal devExp = BigDecimal.ZERO;
        BigDecimal infraAlloc = BigDecimal.ZERO;
        BigDecimal otherExp = BigDecimal.ZERO;
        for (ExpenseRecord e : projectExpenses) {
            if ("DEVELOPMENT".equalsIgnoreCase(e.getCategoryCode())) {
                devExp = devExp.add(e.getAmount());
            } else if (INFRA_CODES.contains(e.getCategoryCode()) || SOFTWARE_CODES.contains(e.getCategoryCode())) {
                infraAlloc = infraAlloc.add(e.getAmount());
            } else {
                otherExp = otherExp.add(e.getAmount());
            }
        }

        BigDecimal payrollAlloc = payrollRepository.findAllByOrderByPayMonthDescIdDesc().stream()
                .filter(p -> p.getProject() != null && p.getProject().getId().equals(project.getId()))
                .filter(p -> p.getPaymentStatus() != PayrollPaymentStatus.REVERSED)
                .map(PayrollRecord::getNetPay)
                .reduce(BigDecimal.ZERO, BigDecimal::add);

        BigDecimal totalCost = devExp.add(infraAlloc).add(payrollAlloc).add(otherExp);
        BigDecimal revenueBase = totalPaymentsReceived.compareTo(BigDecimal.ZERO) > 0 ? totalPaymentsReceived : contractValue;
        BigDecimal profitOrLoss = totalPaymentsReceived.subtract(totalCost);
        double margin = revenueBase.compareTo(BigDecimal.ZERO) > 0
                ? profitOrLoss.multiply(BigDecimal.valueOf(100)).divide(revenueBase, 1, RoundingMode.HALF_UP).doubleValue()
                : 0.0;

        return new ProjectProfitabilityDto(
                project.getId(),
                project.getCode(),
                project.getName(),
                project.getOrganization() != null ? project.getOrganization().getName() : "—",
                project.getStatus() != null ? project.getStatus().name() : ProjectStatus.ACTIVE.name(),
                contractValue,
                advanceReceived,
                totalPaymentsReceived,
                pendingClientPayments,
                devExp,
                payrollAlloc,
                infraAlloc,
                otherExp,
                totalCost,
                profitOrLoss,
                margin
        );
    }

    private ExpenseRecord approveExpenseInternal(ExpenseRecord rec, String ipAddress) {
        if (rec.getAccrualTxnId() != null) {
            return rec;
        }
        ExpenseCategoryEntity cat = integrationService.resolveCategoryEntity(rec.getCategoryCode());
        FinancialAccount apAccount = ledgerService.requireSystemAccount("2000");
        FinancialTransaction accrual = ledgerService.postJournal(
                LedgerTransactionType.EXPENSE_ACCRUAL,
                cat.getCode(),
                rec.getExpenseDate(),
                "EXPENSE",
                rec.getId(),
                cat.getLedgerAccount(),
                null,
                "EXP-ACCRUAL-" + rec.getId(),
                "Expense approved & accrued: " + rec.getTitle(),
                List.of(
                        new JournalLine(cat.getLedgerAccount(), EntryType.DEBIT, rec.getAmount(), rec.getProject(), rec.getExpenseNumber()),
                        new JournalLine(apAccount, EntryType.CREDIT, rec.getAmount(), rec.getProject(), rec.getExpenseNumber())
                ),
                ipAddress
        );
        rec.setApprovalStatus(FinanceExpenseApprovalStatus.APPROVED);
        rec.setApprovedBy(resolveActor());
        rec.setApprovedAt(attendanceClock.instant());
        rec.setAccrualTxnId(accrual.getId());
        return expenseRepository.save(rec);
    }

    private ExpenseRecord payExpenseInternal(
            ExpenseRecord rec, FinancialAccount payAccount, String method,
            BigDecimal payAmt, LocalDate payDate, String refNo, String ipAddress) {
        FinancialAccount apAccount = ledgerService.requireSystemAccount("2000");
        String idempRef = PaymentGatewayContext.getIdempotencyKey() != null
                ? "EXP-PAY-" + PaymentGatewayContext.getIdempotencyKey()
                : "EXP-PAY-" + rec.getId() + "-" + UUID.randomUUID();
        FinancialTransaction payTxn = ledgerService.postJournal(
                LedgerTransactionType.EXPENSE_PAYMENT,
                rec.getCategoryCode(),
                payDate,
                "EXPENSE",
                rec.getId(),
                payAccount,
                method,
                idempRef,
                "Expense paid: " + rec.getTitle() + (refNo != null ? " (Ref: " + refNo + ")" : ""),
                List.of(
                        new JournalLine(apAccount, EntryType.DEBIT, payAmt, rec.getProject(), rec.getExpenseNumber()),
                        new JournalLine(payAccount, EntryType.CREDIT, payAmt, rec.getProject(), rec.getExpenseNumber())
                ),
                ipAddress
        );
        BigDecimal totalPaid = rec.getPaidAmount().add(payAmt);
        rec.setPaidAmount(totalPaid);
        rec.setPaymentAccount(payAccount);
        rec.setPaymentMethod(method);
        rec.setPaymentTxnId(payTxn.getId());
        rec.setPaymentStatus(totalPaid.compareTo(rec.getAmount()) >= 0
                ? FinanceExpensePaymentStatus.PAID
                : FinanceExpensePaymentStatus.PARTIALLY_PAID);
        rec.setApprovalStatus(FinanceExpenseApprovalStatus.POSTED);
        return expenseRepository.save(rec);
    }

    private void applyExpenseFields(ExpenseRecord rec, ExpenseRecordUpsertRequest req) {
        String catCode = integrationService.normalizeCategoryCode(req.categoryCode());
        Project project = req.projectId() != null
                ? projectRepository.findByIdAndDeletedAtIsNull(req.projectId())
                        .orElseThrow(() -> new ResourceNotFoundException("Project not found."))
                : null;
        rec.setCategoryCode(catCode);
        rec.setTitle(req.title().trim());
        rec.setVendorName(trimToNull(req.vendorName()));
        rec.setVendorInvoiceNo(trimToNull(req.vendorInvoiceNo()));
        rec.setProject(project);
        rec.setProviderName(trimToNull(req.providerName()));
        rec.setServiceType(trimToNull(req.serviceType()));
        rec.setExpenseDate(req.expenseDate());
        rec.setDueDate(req.dueDate());
        rec.setAmount(req.amount().setScale(2, RoundingMode.HALF_UP));
        rec.setCurrency("INR");
        rec.setRecurring(Boolean.TRUE.equals(req.recurring()));
        rec.setRecurrenceCycle(trimToNull(req.recurrenceCycle()));
        rec.setNextRenewalDate(req.nextRenewalDate());
        rec.setPaymentMethod(trimToNull(req.paymentMethod()));
        rec.setNotes(trimToNull(req.notes()));
    }

    private void applyBudgetFields(FinancialBudget budget, FinancialBudgetUpsertRequest req) {
        Project project = req.projectId() != null
                ? projectRepository.findByIdAndDeletedAtIsNull(req.projectId())
                        .orElseThrow(() -> new ResourceNotFoundException("Project not found."))
                : null;
        budget.setName(req.name().trim());
        budget.setBudgetType(req.budgetType());
        budget.setCategoryCode(trimToNull(req.categoryCode()));
        budget.setPeriodKey(req.periodKey().trim());
        budget.setProject(project);
        budget.setAllocatedAmount(req.allocatedAmount().setScale(2, RoundingMode.HALF_UP));
        budget.setWarningThresholdPct(req.warningThresholdPct() != null ? req.warningThresholdPct() : 80);
        budget.setCurrency("INR");
        budget.setActive(true);
        budget.setNotes(trimToNull(req.notes()));
    }

    private BudgetStatusDto toBudgetDto(FinancialBudget b) {
        BigDecimal actualSpent = computeBudgetActualSpent(b);
        BigDecimal remaining = b.getAllocatedAmount().subtract(actualSpent);
        double pct = b.getAllocatedAmount().compareTo(BigDecimal.ZERO) > 0
                ? actualSpent.multiply(BigDecimal.valueOf(100))
                        .divide(b.getAllocatedAmount(), 1, RoundingMode.HALF_UP).doubleValue()
                : 0.0;
        boolean overspent = actualSpent.compareTo(b.getAllocatedAmount()) > 0;
        boolean warning = pct >= b.getWarningThresholdPct();

        return new BudgetStatusDto(
                b.getId(),
                b.getBudgetCode(),
                b.getName(),
                b.getBudgetType().name(),
                b.getCategoryCode(),
                b.getPeriodKey(),
                b.getProject() != null ? b.getProject().getId() : null,
                b.getProject() != null ? b.getProject().getName() : null,
                b.getAllocatedAmount(),
                actualSpent,
                remaining,
                pct,
                b.getWarningThresholdPct(),
                overspent,
                warning,
                b.getCurrency()
        );
    }

    private BigDecimal computeBudgetActualSpent(FinancialBudget b) {
        LocalDate start;
        LocalDate end;
        try {
            if (b.getPeriodKey().length() == 7) {
                YearMonth ym = YearMonth.parse(b.getPeriodKey());
                start = ym.atDay(1);
                end = ym.atEndOfMonth();
            } else {
                int yr = Integer.parseInt(b.getPeriodKey());
                start = LocalDate.of(yr, 1, 1);
                end = LocalDate.of(yr, 12, 31);
            }
        } catch (Exception ex) {
            start = todayIst().withDayOfMonth(1);
            end = todayIst();
        }

        List<ExpenseRecord> expenses = expenseRepository.findByExpenseDateBetweenOrderByExpenseDateDescIdDesc(start, end)
                .stream()
                .filter(e -> e.getApprovalStatus() != FinanceExpenseApprovalStatus.DRAFT
                        && e.getApprovalStatus() != FinanceExpenseApprovalStatus.REVERSED)
                .toList();

        return switch (b.getBudgetType()) {
            case INFRASTRUCTURE -> expenses.stream()
                    .filter(e -> INFRA_CODES.contains(e.getCategoryCode()) || SOFTWARE_CODES.contains(e.getCategoryCode()))
                    .map(ExpenseRecord::getAmount).reduce(BigDecimal.ZERO, BigDecimal::add);
            case MARKETING -> expenses.stream()
                    .filter(e -> "MARKETING".equals(e.getCategoryCode()) || "ADVERTISING".equals(e.getCategoryCode()))
                    .map(ExpenseRecord::getAmount).reduce(BigDecimal.ZERO, BigDecimal::add);
            case PROJECT -> expenses.stream()
                    .filter(e -> b.getProject() != null && e.getProject() != null
                            && e.getProject().getId().equals(b.getProject().getId()))
                    .map(ExpenseRecord::getAmount).reduce(BigDecimal.ZERO, BigDecimal::add);
            case PAYROLL -> payrollRepository.findAllByOrderByPayMonthDescIdDesc().stream()
                    .filter(p -> p.getPaymentStatus() != PayrollPaymentStatus.REVERSED)
                    .filter(p -> p.getPayMonth().startsWith(b.getPeriodKey()))
                    .map(PayrollRecord::getNetPay).reduce(BigDecimal.ZERO, BigDecimal::add);
            case OPERATIONAL -> expenses.stream()
                    .filter(e -> !INFRA_CODES.contains(e.getCategoryCode()) && !"EMPLOYEE_SALARIES".equals(e.getCategoryCode()))
                    .map(ExpenseRecord::getAmount).reduce(BigDecimal.ZERO, BigDecimal::add);
            default -> {
                BigDecimal expSum = expenses.stream().map(ExpenseRecord::getAmount).reduce(BigDecimal.ZERO, BigDecimal::add);
                BigDecimal paySum = payrollRepository.findAllByOrderByPayMonthDescIdDesc().stream()
                        .filter(p -> p.getPaymentStatus() != PayrollPaymentStatus.REVERSED)
                        .filter(p -> p.getPayMonth().startsWith(b.getPeriodKey()))
                        .map(PayrollRecord::getNetPay).reduce(BigDecimal.ZERO, BigDecimal::add);
                yield expSum.add(paySum);
            }
        };
    }

    private FinanceAccountDto toAccountDto(FinancialAccount a) {
        return new FinanceAccountDto(
                a.getId(), a.getAccountCode(), a.getName(), a.getAccountClass().name(),
                a.getAccountSubtype(), a.isCashAccount(), a.getCurrency(),
                a.getInstitutionName(), a.getAccountLast4(), a.getOpeningBalance(),
                a.getCurrentBalance(), a.isSystemAccount(), a.isActive(), a.getNotes()
        );
    }

    private FinanceTransactionDto toTxnDto(FinancialTransaction t) {
        List<FinanceEntryDto> entries = entryRepository.findByTransactionIdOrderByIdAsc(t.getId()).stream()
                .map(e -> new FinanceEntryDto(
                        e.getId(),
                        e.getAccount().getId(),
                        e.getAccount().getAccountCode(),
                        e.getAccount().getName(),
                        e.getProject() != null ? e.getProject().getId() : null,
                        e.getProject() != null ? e.getProject().getName() : null,
                        e.getEntryType().name(),
                        e.getAmount(),
                        e.getLineMemo()
                ))
                .toList();
        return new FinanceTransactionDto(
                t.getId(), t.getTransactionNumber(), t.getTransactionType().name(),
                t.getCategory(), t.getAmount(), t.getCurrency(), t.getTransactionDate(),
                t.getSourceModule(), t.getSourceRecordId(),
                t.getPrimaryAccount() != null ? t.getPrimaryAccount().getName() : null,
                t.getPaymentMethod(), t.getStatus(), t.getReversedTransactionId(),
                t.getDescription(), t.getCreatedAt(), entries
        );
    }

    private IncomeRecordDto toIncomeDto(IncomeRecord r) {
        return new IncomeRecordDto(
                r.getId(), r.getIncomeNumber(), r.getSourceType().name(), r.getTitle(),
                r.getOrganization() != null ? r.getOrganization().getId() : null,
                r.getOrganization() != null ? r.getOrganization().getName() : null,
                r.getProject() != null ? r.getProject().getId() : null,
                r.getProject() != null ? r.getProject().getName() : null,
                r.getInvoice() != null ? r.getInvoice().getId() : null,
                r.getInvoice() != null ? r.getInvoice().getInvoiceNumber() : null,
                r.getPayment() != null ? r.getPayment().getId() : null,
                r.getAccount() != null ? r.getAccount().getId() : null,
                r.getAccount() != null ? r.getAccount().getName() : null,
                r.getAmount(), r.getRefundedAmount(), r.getCurrency(), r.getPaymentMethod(),
                r.getTransactionReference(), r.getIncomeDate(), r.getStatus().name(),
                r.getLedgerTransactionId(), r.getNotes(), r.getCreatedAt()
        );
    }

    private ExpenseRecordDto toExpenseDto(ExpenseRecord e) {
        BigDecimal balanceUnpaid = e.getApprovalStatus() == FinanceExpenseApprovalStatus.REVERSED
                ? BigDecimal.ZERO
                : e.getAmount().subtract(e.getPaidAmount()).max(BigDecimal.ZERO);
        return new ExpenseRecordDto(
                e.getId(), e.getExpenseNumber(),
                e.getLegacyExpense() != null ? e.getLegacyExpense().getId() : null,
                e.getCategoryCode(), e.getCategoryCode().replace('_', ' '), e.getTitle(),
                e.getVendorName(), e.getVendorInvoiceNo(),
                e.getProject() != null ? e.getProject().getId() : null,
                e.getProject() != null ? e.getProject().getName() : null,
                e.getProviderName(), e.getServiceType(), e.getExpenseDate(), e.getDueDate(),
                e.getAmount(), e.getPaidAmount(), balanceUnpaid, e.getCurrency(),
                e.getPaymentStatus().name(), e.getApprovalStatus().name(),
                e.isRecurring(), e.getRecurrenceCycle(), e.getNextRenewalDate(),
                e.getPaymentAccount() != null ? e.getPaymentAccount().getName() : null,
                e.getPaymentMethod(), e.getAccrualTxnId(), e.getPaymentTxnId(),
                e.getNotes(), e.getCreatedAt()
        );
    }

    private PayrollEntryDto toPayrollDto(PayrollRecord p) {
        return new PayrollEntryDto(
                p.getId(), p.getPayrollCode(), p.getEmployee().getId(),
                p.getEmployee().getFullName(), p.getEmployee().getEmail(),
                p.getEmployee().getDepartment(), p.getPayMonth(),
                p.getBaseSalary(), p.getBonus(), p.getAllowances(), p.getDeductions(), p.getNetPay(),
                p.getCurrency(), p.getPaymentStatus().name(), p.getPaymentDate(),
                p.getPaymentAccount() != null ? p.getPaymentAccount().getName() : null,
                p.getPaymentMethod(), p.getTransactionReference(),
                p.getProject() != null ? p.getProject().getId() : null,
                p.getProject() != null ? p.getProject().getName() : null,
                p.getNotes()
        );
    }

    private void recomputeInvoiceSettlementWithIncome(Invoice invoice) {
        BigDecimal paymentSettled = paymentRepository.findByInvoiceIdOrderByPaidAtDescIdDesc(invoice.getId()).stream()
                .filter(p -> "SETTLED".equalsIgnoreCase(p.getStatus())
                        || "RECONCILED".equalsIgnoreCase(p.getStatus())
                        || "PARTIALLY_REFUNDED".equalsIgnoreCase(p.getStatus()))
                .map(p -> p.getAmount().subtract(p.getRefundedAmount() != null ? p.getRefundedAmount() : BigDecimal.ZERO).max(BigDecimal.ZERO))
                .reduce(BigDecimal.ZERO, BigDecimal::add);

        BigDecimal manualIncomeSettled = incomeRepository.findByInvoiceIdAndPaymentIsNull(invoice.getId()).stream()
                .filter(inc -> inc.getStatus() == IncomeStatus.PAID || inc.getStatus() == IncomeStatus.PARTIALLY_PAID)
                .map(inc -> inc.getAmount().subtract(inc.getRefundedAmount() != null ? inc.getRefundedAmount() : BigDecimal.ZERO).max(BigDecimal.ZERO))
                .reduce(BigDecimal.ZERO, BigDecimal::add);

        BigDecimal settledTotal = paymentSettled.add(manualIncomeSettled).setScale(2, RoundingMode.HALF_UP);
        BigDecimal balanceDue = invoice.getGrandTotal().subtract(settledTotal).max(BigDecimal.ZERO).setScale(2, RoundingMode.HALF_UP);
        invoice.setPaidAmount(settledTotal);
        invoice.setBalanceDue(balanceDue);
        invoice.setPaymentStatus(balanceDue.compareTo(BigDecimal.ZERO) == 0
                ? PaymentStatus.PAID
                : (settledTotal.compareTo(BigDecimal.ZERO) > 0 ? PaymentStatus.PARTIALLY_PAID : PaymentStatus.UNPAID));
        invoiceRepository.save(invoice);
    }

    private ExpenseRecord findExpenseOrThrow(Long id) {
        return expenseRepository.findLockedById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Expense record not found."));
    }

    private record DateRange(String period, LocalDate start, LocalDate end) {
    }

    private DateRange resolveDateRange(String period, LocalDate startDate, LocalDate endDate) {
        LocalDate today = todayIst();
        String p = (period != null && !period.isBlank()) ? period.trim().toUpperCase(Locale.ROOT) : "MONTHLY";
        if (startDate != null && endDate != null) {
            return new DateRange("CUSTOM", startDate, endDate);
        }
        return switch (p) {
            case "DAILY" -> new DateRange("DAILY", today, today);
            case "WEEKLY" -> new DateRange("WEEKLY", today.with(DayOfWeek.MONDAY), today);
            case "QUARTERLY" -> {
                int qMonth = ((today.getMonthValue() - 1) / 3) * 3 + 1;
                yield new DateRange("QUARTERLY", LocalDate.of(today.getYear(), qMonth, 1), today);
            }
            case "YEARLY" -> new DateRange("YEARLY", LocalDate.of(today.getYear(), 1, 1), today);
            case "ALL" -> new DateRange("ALL", LocalDate.of(2020, 1, 1), today.plusYears(1));
            default -> new DateRange("MONTHLY", today.withDayOfMonth(1), today);
        };
    }

    private LocalDate todayIst() {
        return attendanceClock.instant().atZone(IST).toLocalDate();
    }

    private User resolveActor() {
        return SecurityUtils.getCurrentUser()
                .flatMap(d -> userRepository.findByIdAndDeletedAtIsNull(d.getId()))
                .orElse(null);
    }

    private String trimToNull(String val) {
        if (val == null) return null;
        String t = val.trim();
        return t.isEmpty() ? null : t;
    }

    private String fmt(BigDecimal val) {
        return (val != null ? val : BigDecimal.ZERO).setScale(2, RoundingMode.HALF_UP).toPlainString();
    }

    private String escapeJson(String raw) {
        return raw == null ? "" : raw.replace("\\", "\\\\").replace("\"", "\\\"");
    }
}
