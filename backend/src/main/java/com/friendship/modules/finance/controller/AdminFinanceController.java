package com.friendship.modules.finance.controller;

import com.friendship.config.AppProperties;
import com.friendship.exception.ForbiddenException;
import com.friendship.exception.ResourceNotFoundException;
import com.friendship.util.FileUploadSecurity;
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
import com.friendship.modules.finance.dto.FinanceResponses.EmployeeCompensationDto;
import com.friendship.modules.finance.dto.FinanceResponses.ExpenseRecordDto;
import com.friendship.modules.finance.dto.FinanceResponses.FinanceAccountDto;
import com.friendship.modules.finance.dto.FinanceResponses.FinanceAuditDto;
import com.friendship.modules.finance.dto.FinanceResponses.FinanceOverviewResponse;
import com.friendship.modules.finance.dto.FinanceResponses.FinanceReportResponse;
import com.friendship.modules.finance.dto.FinanceResponses.FinanceTransactionDto;
import com.friendship.modules.finance.dto.FinanceResponses.IncomeRecordDto;
import com.friendship.modules.finance.dto.FinanceResponses.InfrastructureOverviewDto;
import com.friendship.modules.finance.dto.FinanceResponses.PayrollEntryDto;
import com.friendship.modules.finance.dto.FinanceResponses.ProjectProfitabilityDto;
import com.friendship.modules.finance.entity.ExpenseCategoryEntity;
import com.friendship.modules.finance.entity.FinancialAttachment;
import com.friendship.modules.finance.entity.FinancialReconciliation;
import com.friendship.modules.finance.service.FinanceExportService;
import com.friendship.modules.finance.service.FinanceManagementService;
import com.friendship.modules.payments.service.PaymentGatewayContext;
import com.friendship.modules.payments.service.PaymentIdempotencyService;
import com.friendship.security.CustomUserDetails;
import com.friendship.security.SecurityUtils;
import com.friendship.util.RequestUtils;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.validation.Valid;
import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.time.Instant;
import java.time.LocalDate;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import lombok.RequiredArgsConstructor;
import org.springframework.core.io.PathResource;
import org.springframework.core.io.Resource;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.http.ContentDisposition;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.multipart.MultipartFile;

@RestController
@RequestMapping({"/api/admin/finance", "/api/v1/admin/finance"})
@RequiredArgsConstructor
@Tag(name = "Admin Finance & Accounts", description = "Double-entry ledger, cash flow, income, expenses, infrastructure, payroll, budgets, P&L, reports and audit logs")
public class AdminFinanceController {

    private final FinanceManagementService financeService;
    private final FinanceExportService exportService;
    private final PaymentIdempotencyService idempotencyService;
    private final AppProperties appProperties;

    public record ExpenseCategoryView(
            Long id,
            String code,
            String label,
            boolean infrastructure,
            boolean software,
            boolean payroll
    ) {
        static ExpenseCategoryView from(ExpenseCategoryEntity entity) {
            return new ExpenseCategoryView(
                    entity.getId(),
                    entity.getCode(),
                    entity.getLabel(),
                    entity.isInfrastructure(),
                    entity.isSoftware(),
                    entity.isPayroll()
            );
        }
    }

    public record ReconciliationView(
            Long id,
            Long accountId,
            LocalDate statementDate,
            java.math.BigDecimal statementBalance,
            java.math.BigDecimal bookBalance,
            java.math.BigDecimal varianceAmount,
            String status,
            String notes,
            Instant createdAt
    ) {
    }

    public record AttachmentView(
            Long id,
            String entityType,
            Long entityId,
            String fileName,
            String contentType,
            long fileSize,
            Instant createdAt
    ) {
        static AttachmentView from(FinancialAttachment att) {
            return new AttachmentView(
                    att.getId(),
                    att.getEntityType(),
                    att.getEntityId(),
                    att.getFileName(),
                    att.getContentType(),
                    att.getFileSize(),
                    att.getCreatedAt()
            );
        }
    }

    @GetMapping("/overview")
    @PreAuthorize("hasAnyAuthority('*', 'finance:read') and hasAnyAuthority('*', 'admin:access')")
    @Operation(summary = "Financial overview dashboard with 12 KPIs, charts, pending payments and budget status")
    public ResponseEntity<FinanceOverviewResponse> getOverview(
            @RequestParam(required = false) String period,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate startDate,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate endDate
    ) {
        return ResponseEntity.ok(financeService.getOverview(period, startDate, endDate));
    }

    @GetMapping("/income")
    @PreAuthorize("hasAnyAuthority('*', 'finance:read') and hasAnyAuthority('*', 'admin:access')")
    public ResponseEntity<List<IncomeRecordDto>> listIncome(
            @RequestParam(required = false) String search,
            @RequestParam(required = false) String status,
            @RequestParam(required = false) String sourceType,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate startDate,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate endDate
    ) {
        return ResponseEntity.ok(financeService.listIncome(search, status, sourceType, startDate, endDate));
    }

    @PostMapping("/income")
    @PreAuthorize("hasAnyAuthority('*', 'finance:write') and hasAnyAuthority('*', 'admin:access')")
    public ResponseEntity<IncomeRecordDto> createIncome(
            @Valid @RequestBody IncomeCreateRequest request,
            HttpServletRequest httpRequest
    ) {
        String idempotencyKey = PaymentIdempotencyService.extractKey(httpRequest);
        Long actorId = SecurityUtils.getCurrentUser().map(CustomUserDetails::getId).orElse(0L);
        String ip = RequestUtils.resolveClientIp(httpRequest);
        IncomeRecordDto result = idempotencyService.executeIdempotent(
                "FINANCE_MANUAL_INCOME:" + actorId,
                idempotencyKey,
                Map.of("actorId", actorId, "request", request),
                actorId,
                HttpStatus.CREATED.value(),
                IncomeRecordDto.class,
                () -> {
                    PaymentGatewayContext.setIdempotencyKey(idempotencyKey);
                    try {
                        return financeService.createManualIncome(request, ip);
                    } finally {
                        PaymentGatewayContext.clear();
                    }
                }
        );
        return ResponseEntity.status(HttpStatus.CREATED).body(result);
    }

    @PostMapping("/income/{incomeId}/reverse")
    @PreAuthorize("hasAnyAuthority('*', 'finance:approve') and hasAnyAuthority('*', 'admin:access')")
    public ResponseEntity<IncomeRecordDto> reverseIncome(
            @PathVariable Long incomeId,
            @Valid @RequestBody ReversalRequest request,
            HttpServletRequest httpRequest
    ) {
        return ResponseEntity.ok(financeService.reverseIncome(
                incomeId, request, RequestUtils.resolveClientIp(httpRequest)));
    }

    @GetMapping("/expense-categories")
    @PreAuthorize("hasAnyAuthority('*', 'finance:read') and hasAnyAuthority('*', 'admin:access')")
    public ResponseEntity<List<ExpenseCategoryView>> listExpenseCategories() {
        return ResponseEntity.ok(financeService.listExpenseCategories().stream()
                .map(ExpenseCategoryView::from)
                .toList());
    }

    @GetMapping("/expenses")
    @PreAuthorize("hasAnyAuthority('*', 'finance:read') and hasAnyAuthority('*', 'admin:access')")
    public ResponseEntity<List<ExpenseRecordDto>> listExpenses(
            @RequestParam(required = false) String search,
            @RequestParam(required = false) String categoryCode,
            @RequestParam(required = false) String status,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate startDate,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate endDate
    ) {
        return ResponseEntity.ok(financeService.listExpenses(search, categoryCode, status, startDate, endDate));
    }

    @PostMapping("/expenses")
    @PreAuthorize("hasAnyAuthority('*', 'finance:write') and hasAnyAuthority('*', 'admin:access')")
    public ResponseEntity<ExpenseRecordDto> createExpense(
            @Valid @RequestBody ExpenseRecordUpsertRequest request,
            HttpServletRequest httpRequest
    ) {
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(financeService.createExpense(request, RequestUtils.resolveClientIp(httpRequest)));
    }

    @PutMapping("/expenses/{expenseId}")
    @PreAuthorize("hasAnyAuthority('*', 'finance:write') and hasAnyAuthority('*', 'admin:access')")
    public ResponseEntity<ExpenseRecordDto> updateDraftExpense(
            @PathVariable Long expenseId,
            @Valid @RequestBody ExpenseRecordUpsertRequest request,
            HttpServletRequest httpRequest
    ) {
        return ResponseEntity.ok(financeService.updateDraftExpense(
                expenseId, request, RequestUtils.resolveClientIp(httpRequest)));
    }

    @PostMapping("/expenses/{expenseId}/approve")
    @PreAuthorize("hasAnyAuthority('*', 'finance:approve') and hasAnyAuthority('*', 'admin:access')")
    public ResponseEntity<ExpenseRecordDto> approveExpense(
            @PathVariable Long expenseId,
            HttpServletRequest httpRequest
    ) {
        return ResponseEntity.ok(financeService.approveExpense(
                expenseId, RequestUtils.resolveClientIp(httpRequest)));
    }

    @PostMapping("/expenses/{expenseId}/pay")
    @PreAuthorize("hasAnyAuthority('*', 'finance:write') and hasAnyAuthority('*', 'admin:access')")
    public ResponseEntity<ExpenseRecordDto> payExpense(
            @PathVariable Long expenseId,
            @Valid @RequestBody PayExpenseRequest request,
            HttpServletRequest httpRequest
    ) {
        String idempotencyKey = PaymentIdempotencyService.extractKey(httpRequest);
        Long actorId = SecurityUtils.getCurrentUser().map(CustomUserDetails::getId).orElse(0L);
        String ip = RequestUtils.resolveClientIp(httpRequest);
        ExpenseRecordDto result = idempotencyService.executeIdempotent(
                "FINANCE_PAY_EXPENSE:" + actorId + ":" + expenseId,
                idempotencyKey,
                Map.of("actorId", actorId, "expenseId", expenseId, "request", request),
                actorId,
                HttpStatus.OK.value(),
                ExpenseRecordDto.class,
                () -> {
                    PaymentGatewayContext.setIdempotencyKey(idempotencyKey);
                    try {
                        return financeService.payExpense(expenseId, request, ip);
                    } finally {
                        PaymentGatewayContext.clear();
                    }
                }
        );
        return ResponseEntity.ok(result);
    }

    @PostMapping("/expenses/{expenseId}/reverse")
    @PreAuthorize("hasAnyAuthority('*', 'finance:approve') and hasAnyAuthority('*', 'admin:access')")
    public ResponseEntity<ExpenseRecordDto> reverseExpense(
            @PathVariable Long expenseId,
            @Valid @RequestBody ReversalRequest request,
            HttpServletRequest httpRequest
    ) {
        return ResponseEntity.ok(financeService.reverseExpense(
                expenseId, request, RequestUtils.resolveClientIp(httpRequest)));
    }

    @GetMapping("/infrastructure")
    @PreAuthorize("hasAnyAuthority('*', 'finance:read') and hasAnyAuthority('*', 'admin:access')")
    public ResponseEntity<InfrastructureOverviewDto> getInfrastructure() {
        return ResponseEntity.ok(financeService.getInfrastructureOverview());
    }

    @GetMapping("/payroll")
    @PreAuthorize("hasAnyAuthority('*', 'finance:read') and hasAnyAuthority('*', 'admin:access')")
    public ResponseEntity<Map<String, Object>> getPayroll(
            @RequestParam(required = false) String payMonth
    ) {
        return ResponseEntity.ok(financeService.getPayrollDashboard(payMonth));
    }

    @PutMapping("/payroll/compensation/{employeeId}")
    @PreAuthorize("hasAnyAuthority('*', 'finance:write') and hasAnyAuthority('*', 'admin:access')")
    public ResponseEntity<EmployeeCompensationDto> upsertCompensation(
            @PathVariable Long employeeId,
            @Valid @RequestBody EmployeeCompensationRequest request,
            HttpServletRequest httpRequest
    ) {
        return ResponseEntity.ok(financeService.upsertCompensation(
                employeeId, request, RequestUtils.resolveClientIp(httpRequest)));
    }

    @PostMapping("/payroll/generate")
    @PreAuthorize("hasAnyAuthority('*', 'finance:write') and hasAnyAuthority('*', 'admin:access')")
    public ResponseEntity<PayrollEntryDto> generatePayroll(
            @Valid @RequestBody GeneratePayrollRequest request,
            HttpServletRequest httpRequest
    ) {
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(financeService.generatePayroll(request, RequestUtils.resolveClientIp(httpRequest)));
    }

    @PostMapping("/payroll/{payrollId}/pay")
    @PreAuthorize("hasAnyAuthority('*', 'finance:approve') and hasAnyAuthority('*', 'admin:access')")
    public ResponseEntity<PayrollEntryDto> payPayroll(
            @PathVariable Long payrollId,
            @Valid @RequestBody PayPayrollRequest request,
            HttpServletRequest httpRequest
    ) {
        String idempotencyKey = PaymentIdempotencyService.extractKey(httpRequest);
        Long actorId = SecurityUtils.getCurrentUser().map(CustomUserDetails::getId).orElse(0L);
        String ip = RequestUtils.resolveClientIp(httpRequest);
        PayrollEntryDto result = idempotencyService.executeIdempotent(
                "FINANCE_PAY_PAYROLL:" + actorId + ":" + payrollId,
                idempotencyKey,
                Map.of("actorId", actorId, "payrollId", payrollId, "request", request),
                actorId,
                HttpStatus.OK.value(),
                PayrollEntryDto.class,
                () -> {
                    PaymentGatewayContext.setIdempotencyKey(idempotencyKey);
                    try {
                        return financeService.payPayroll(payrollId, request, ip);
                    } finally {
                        PaymentGatewayContext.clear();
                    }
                }
        );
        return ResponseEntity.ok(result);
    }

    @GetMapping("/accounts")
    @PreAuthorize("hasAnyAuthority('*', 'finance:read') and hasAnyAuthority('*', 'admin:access')")
    public ResponseEntity<List<FinanceAccountDto>> listAccounts() {
        return ResponseEntity.ok(financeService.listAccounts());
    }

    @PostMapping("/accounts")
    @PreAuthorize("hasAnyAuthority('*', 'finance:write') and hasAnyAuthority('*', 'admin:access')")
    public ResponseEntity<FinanceAccountDto> createAccount(
            @Valid @RequestBody FinancialAccountCreateRequest request,
            HttpServletRequest httpRequest
    ) {
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(financeService.createAccount(request, RequestUtils.resolveClientIp(httpRequest)));
    }

    @PostMapping("/accounts/transfer")
    @PreAuthorize("hasAnyAuthority('*', 'finance:approve') and hasAnyAuthority('*', 'admin:access')")
    public ResponseEntity<FinanceTransactionDto> transferBetweenAccounts(
            @Valid @RequestBody AccountTransferRequest request,
            HttpServletRequest httpRequest
    ) {
        String idempotencyKey = PaymentIdempotencyService.extractKey(httpRequest);
        Long actorId = SecurityUtils.getCurrentUser().map(CustomUserDetails::getId).orElse(0L);
        String ip = RequestUtils.resolveClientIp(httpRequest);
        FinanceTransactionDto result = idempotencyService.executeIdempotent(
                "FINANCE_ACCOUNT_TRANSFER:" + actorId,
                idempotencyKey,
                Map.of("actorId", actorId, "request", request),
                actorId,
                HttpStatus.CREATED.value(),
                FinanceTransactionDto.class,
                () -> {
                    PaymentGatewayContext.setIdempotencyKey(idempotencyKey);
                    try {
                        return financeService.transferBetweenAccounts(request, ip);
                    } finally {
                        PaymentGatewayContext.clear();
                    }
                }
        );
        return ResponseEntity.status(HttpStatus.CREATED).body(result);
    }

    @PostMapping("/accounts/{accountId}/reconcile")
    @PreAuthorize("hasAnyAuthority('*', 'finance:approve') and hasAnyAuthority('*', 'admin:access')")
    public ResponseEntity<ReconciliationView> reconcileAccount(
            @PathVariable Long accountId,
            @Valid @RequestBody ReconcileAccountRequest request,
            HttpServletRequest httpRequest
    ) {
        FinancialReconciliation rec = financeService.reconcileAccount(
                accountId, request, RequestUtils.resolveClientIp(httpRequest));
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(new ReconciliationView(
                        rec.getId(),
                        accountId,
                        rec.getStatementDate(),
                        rec.getStatementBalance(),
                        rec.getBookBalance(),
                        rec.getVarianceAmount(),
                        rec.getStatus(),
                        rec.getNotes(),
                        rec.getCreatedAt()
                ));
    }

    @GetMapping("/accounts/{accountId}/transactions")
    @PreAuthorize("hasAnyAuthority('*', 'finance:read') and hasAnyAuthority('*', 'admin:access')")
    public ResponseEntity<List<FinanceTransactionDto>> listAccountTransactions(@PathVariable Long accountId) {
        return ResponseEntity.ok(financeService.listAccountTransactions(accountId));
    }

    @GetMapping("/cash-flow")
    @PreAuthorize("hasAnyAuthority('*', 'finance:read') and hasAnyAuthority('*', 'admin:access')")
    public ResponseEntity<Map<String, Object>> getCashFlow(
            @RequestParam(required = false) String period,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate startDate,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate endDate
    ) {
        return ResponseEntity.ok(financeService.getCashFlowStatement(period, startDate, endDate));
    }

    @GetMapping("/profit-loss")
    @PreAuthorize("hasAnyAuthority('*', 'finance:read') and hasAnyAuthority('*', 'admin:access')")
    public ResponseEntity<Map<String, Object>> getProfitLoss(
            @RequestParam(required = false) String period,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate startDate,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate endDate
    ) {
        return ResponseEntity.ok(financeService.getProfitAndLossStatement(period, startDate, endDate));
    }

    @GetMapping("/projects")
    @PreAuthorize("hasAnyAuthority('*', 'finance:read') and hasAnyAuthority('*', 'admin:access')")
    public ResponseEntity<List<ProjectProfitabilityDto>> listProjects() {
        return ResponseEntity.ok(financeService.listProjectProfitability());
    }

    @GetMapping("/projects/{projectId}")
    @PreAuthorize("hasAnyAuthority('*', 'finance:read') and hasAnyAuthority('*', 'admin:access')")
    public ResponseEntity<ProjectProfitabilityDto> getProjectDetail(@PathVariable Long projectId) {
        return ResponseEntity.ok(financeService.getProjectProfitabilityDetail(projectId));
    }

    @GetMapping("/budgets")
    @PreAuthorize("hasAnyAuthority('*', 'finance:read') and hasAnyAuthority('*', 'admin:access')")
    public ResponseEntity<List<BudgetStatusDto>> listBudgets() {
        return ResponseEntity.ok(financeService.listBudgets());
    }

    @PostMapping("/budgets")
    @PreAuthorize("hasAnyAuthority('*', 'finance:write') and hasAnyAuthority('*', 'admin:access')")
    public ResponseEntity<BudgetStatusDto> createBudget(
            @Valid @RequestBody FinancialBudgetUpsertRequest request,
            HttpServletRequest httpRequest
    ) {
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(financeService.createBudget(request, RequestUtils.resolveClientIp(httpRequest)));
    }

    @PutMapping("/budgets/{budgetId}")
    @PreAuthorize("hasAnyAuthority('*', 'finance:write') and hasAnyAuthority('*', 'admin:access')")
    public ResponseEntity<BudgetStatusDto> updateBudget(
            @PathVariable Long budgetId,
            @Valid @RequestBody FinancialBudgetUpsertRequest request,
            HttpServletRequest httpRequest
    ) {
        return ResponseEntity.ok(financeService.updateBudget(
                budgetId, request, RequestUtils.resolveClientIp(httpRequest)));
    }

    @GetMapping("/ledger")
    @PreAuthorize("hasAnyAuthority('*', 'finance:audit') and hasAnyAuthority('*', 'admin:access')")
    public ResponseEntity<List<FinanceTransactionDto>> listLedger(
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate startDate,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate endDate,
            @RequestParam(required = false) String type
    ) {
        return ResponseEntity.ok(financeService.listLedgerTransactions(startDate, endDate, type));
    }

    @GetMapping("/reports")
    @PreAuthorize("hasAnyAuthority('*', 'finance:read') and hasAnyAuthority('*', 'admin:access')")
    public ResponseEntity<FinanceReportResponse> getReport(
            @RequestParam(defaultValue = "INCOME_STATEMENT") String reportType,
            @RequestParam(required = false) String period,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate startDate,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate endDate
    ) {
        return ResponseEntity.ok(financeService.generateReport(reportType, period, startDate, endDate));
    }

    @GetMapping("/reports/export")
    @PreAuthorize("hasAnyAuthority('*', 'finance:read') and hasAnyAuthority('*', 'admin:access')")
    @Operation(summary = "Download financial report as PDF or Excel (.xlsx)")
    public ResponseEntity<byte[]> exportReport(
            @RequestParam(defaultValue = "INCOME_STATEMENT") String reportType,
            @RequestParam(required = false) String period,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate startDate,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate endDate,
            @RequestParam(defaultValue = "PDF") String format
    ) {
        FinanceReportResponse report = financeService.generateReport(reportType, period, startDate, endDate);
        String fmt = format != null ? format.trim().toUpperCase(Locale.ROOT) : "PDF";
        String safeCode = reportType.replaceAll("[^a-zA-Z0-9_-]", "_").toLowerCase(Locale.ROOT);

        HttpHeaders headers = new HttpHeaders();
        if ("EXCEL".equals(fmt) || "XLSX".equals(fmt)) {
            byte[] bytes = exportService.toExcel(report);
            headers.setContentType(MediaType.parseMediaType(
                    "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"));
            headers.setContentDisposition(ContentDisposition.attachment()
                    .filename(safeCode + "-financial-report.xlsx")
                    .build());
            return new ResponseEntity<>(bytes, headers, HttpStatus.OK);
        }

        byte[] bytes = exportService.toPdf(report);
        headers.setContentType(MediaType.APPLICATION_PDF);
        headers.setContentDisposition(ContentDisposition.attachment()
                .filename(safeCode + "-financial-report.pdf")
                .build());
        return new ResponseEntity<>(bytes, headers, HttpStatus.OK);
    }

    @GetMapping("/audit-logs")
    @PreAuthorize("hasAnyAuthority('*', 'finance:audit') and hasAnyAuthority('*', 'admin:access')")
    public ResponseEntity<List<FinanceAuditDto>> listAuditLogs() {
        return ResponseEntity.ok(financeService.listAuditLogs());
    }

    @PostMapping(value = "/attachments", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    @PreAuthorize("hasAnyAuthority('*', 'finance:write') and hasAnyAuthority('*', 'admin:access')")
    public ResponseEntity<AttachmentView> uploadAttachment(
            @RequestParam String entityType,
            @RequestParam Long entityId,
            @RequestParam("file") MultipartFile file,
            HttpServletRequest httpRequest
    ) {
        FinancialAttachment saved = financeService.uploadAttachment(
                entityType, entityId, file, RequestUtils.resolveClientIp(httpRequest));
        return ResponseEntity.status(HttpStatus.CREATED).body(AttachmentView.from(saved));
    }

    @GetMapping("/attachments")
    @PreAuthorize("hasAnyAuthority('*', 'finance:read') and hasAnyAuthority('*', 'admin:access')")
    public ResponseEntity<List<AttachmentView>> listAttachments(
            @RequestParam String entityType,
            @RequestParam Long entityId
    ) {
        return ResponseEntity.ok(financeService.listAttachments(entityType, entityId).stream()
                .map(AttachmentView::from)
                .toList());
    }

    @GetMapping("/attachments/{attachmentId}/download")
    @PreAuthorize("hasAnyAuthority('*', 'finance:read') and hasAnyAuthority('*', 'admin:access')")
    public ResponseEntity<Resource> downloadAttachment(@PathVariable Long attachmentId) {
        FinancialAttachment att = financeService.getAttachment(attachmentId);
        Path path = Path.of(att.getStoragePath()).toAbsolutePath().normalize();
        Path configuredRoot = Path.of(appProperties.getStorage().getDocumentsDir(), "finance")
                .toAbsolutePath().normalize();
        Path legacyRoot = Path.of(System.getProperty("user.dir"), "uploads", "finance")
                .toAbsolutePath().normalize();
        if (!path.startsWith(configuredRoot) && !path.startsWith(legacyRoot)) {
            throw new ForbiddenException("Invalid attachment storage location.");
        }
        if (!Files.exists(path) || !Files.isRegularFile(path)) {
            throw new ResourceNotFoundException("Attachment file is no longer present on storage.");
        }
        String safeMime = FileUploadSecurity.sanitizeDownloadMimeType(att.getContentType(), att.getFileName());
        HttpHeaders headers = new HttpHeaders();
        headers.setContentType(MediaType.parseMediaType(safeMime));
        headers.setContentDisposition(ContentDisposition.attachment().filename(att.getFileName()).build());
        return new ResponseEntity<>(new PathResource(path), headers, HttpStatus.OK);
    }
}
