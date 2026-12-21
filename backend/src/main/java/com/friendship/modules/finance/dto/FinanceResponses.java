package com.friendship.modules.finance.dto;

import java.math.BigDecimal;
import java.time.Instant;
import java.time.LocalDate;
import java.util.List;
import java.util.Map;

public final class FinanceResponses {

    private FinanceResponses() {
    }

    public record FinanceKpisDto(
            BigDecimal totalRevenue,
            BigDecimal totalMoneyReceived,
            BigDecimal totalExpenses,
            BigDecimal infrastructureExpenses,
            BigDecimal employeeSalaryExpenses,
            BigDecimal softwareToolsExpenses,
            BigDecimal operationalExpenses,
            BigDecimal actualAvailableBalance,
            BigDecimal pendingReceivables,
            BigDecimal outstandingPayables,
            BigDecimal netProfit,
            BigDecimal netLoss,
            BigDecimal signedNetProfitLoss,
            String currency
    ) {
    }

    public record SeriesPointDto(
            String label,
            BigDecimal income,
            BigDecimal expense,
            BigDecimal cashIn,
            BigDecimal cashOut,
            BigDecimal net
    ) {
    }

    public record CategoryBreakdownDto(
            String categoryCode,
            String label,
            BigDecimal amount,
            double sharePercent
    ) {
    }

    public record FinanceAccountDto(
            Long id,
            String accountCode,
            String name,
            String accountClass,
            String accountSubtype,
            boolean cashAccount,
            String currency,
            String institutionName,
            String accountLast4,
            BigDecimal openingBalance,
            BigDecimal currentBalance,
            boolean systemAccount,
            boolean active,
            String notes
    ) {
    }

    public record FinanceTransactionDto(
            Long id,
            String transactionNumber,
            String transactionType,
            String category,
            BigDecimal amount,
            String currency,
            LocalDate transactionDate,
            String sourceModule,
            Long sourceRecordId,
            String accountName,
            String paymentMethod,
            String status,
            Long reversedTransactionId,
            String description,
            Instant createdAt,
            List<FinanceEntryDto> entries
    ) {
    }

    public record FinanceEntryDto(
            Long id,
            Long accountId,
            String accountCode,
            String accountName,
            Long projectId,
            String projectName,
            String entryType,
            BigDecimal amount,
            String lineMemo
    ) {
    }

    public record IncomeRecordDto(
            Long id,
            String incomeNumber,
            String sourceType,
            String title,
            Long organizationId,
            String organizationName,
            Long projectId,
            String projectName,
            Long invoiceId,
            String invoiceNumber,
            Long paymentId,
            Long accountId,
            String accountName,
            BigDecimal amount,
            BigDecimal refundedAmount,
            String currency,
            String paymentMethod,
            String transactionReference,
            LocalDate incomeDate,
            String status,
            Long ledgerTransactionId,
            String notes,
            Instant createdAt
    ) {
    }

    public record ExpenseRecordDto(
            Long id,
            String expenseNumber,
            Long legacyExpenseId,
            String categoryCode,
            String categoryLabel,
            String title,
            String vendorName,
            String vendorInvoiceNo,
            Long projectId,
            String projectName,
            String providerName,
            String serviceType,
            LocalDate expenseDate,
            LocalDate dueDate,
            BigDecimal amount,
            BigDecimal paidAmount,
            BigDecimal balanceUnpaid,
            String currency,
            String paymentStatus,
            String approvalStatus,
            boolean recurring,
            String recurrenceCycle,
            LocalDate nextRenewalDate,
            String paymentAccountName,
            String paymentMethod,
            Long accrualTxnId,
            Long paymentTxnId,
            String notes,
            Instant createdAt
    ) {
    }

    public record PayrollEntryDto(
            Long id,
            String payrollCode,
            Long employeeId,
            String employeeName,
            String employeeEmail,
            String department,
            String payMonth,
            BigDecimal baseSalary,
            BigDecimal bonus,
            BigDecimal allowances,
            BigDecimal deductions,
            BigDecimal netPay,
            String currency,
            String paymentStatus,
            LocalDate paymentDate,
            String paymentAccountName,
            String paymentMethod,
            String transactionReference,
            Long projectId,
            String projectName,
            String notes
    ) {
    }

    public record EmployeeCompensationDto(
            Long employeeId,
            String employeeName,
            String employeeEmail,
            String department,
            String designation,
            BigDecimal baseSalary,
            BigDecimal defaultAllowances,
            BigDecimal defaultDeductions,
            String currency,
            LocalDate effectiveFrom,
            String bankAccountMasked
    ) {
    }

    public record BudgetStatusDto(
            Long id,
            String budgetCode,
            String name,
            String budgetType,
            String categoryCode,
            String periodKey,
            Long projectId,
            String projectName,
            BigDecimal allocatedAmount,
            BigDecimal actualSpent,
            BigDecimal remainingAmount,
            double utilizedPercent,
            int warningThresholdPct,
            boolean overspent,
            boolean warningTriggered,
            String currency
    ) {
    }

    public record ProjectProfitabilityDto(
            Long projectId,
            String projectCode,
            String projectName,
            String clientName,
            String status,
            BigDecimal contractValue,
            BigDecimal advanceReceived,
            BigDecimal totalPaymentsReceived,
            BigDecimal pendingClientPayments,
            BigDecimal developmentExpenses,
            BigDecimal employeeCostAllocation,
            BigDecimal infrastructureAllocation,
            BigDecimal otherExpenses,
            BigDecimal totalProjectCost,
            BigDecimal profitOrLoss,
            double profitMarginPercent
    ) {
    }

    public record InfrastructureOverviewDto(
            BigDecimal monthlyRunRate,
            BigDecimal annualProjectedCost,
            BigDecimal actualInfraSpend,
            BigDecimal infraBudgetAllocated,
            List<CategoryBreakdownDto> providerBreakdown,
            List<ExpenseRecordDto> upcomingRenewals,
            List<ExpenseRecordDto> items
    ) {
    }

    public record FinanceOverviewResponse(
            FinanceKpisDto kpis,
            List<SeriesPointDto> monthlyTrend,
            List<CategoryBreakdownDto> expenseBreakdown,
            List<CategoryBreakdownDto> infrastructureBreakdown,
            List<ProjectProfitabilityDto> projectProfitability,
            List<FinanceTransactionDto> recentTransactions,
            List<Map<String, Object>> pendingClientPayments,
            List<ExpenseRecordDto> upcomingRecurringExpenses,
            List<BudgetStatusDto> budgetStatuses,
            Map<String, Object> filters
    ) {
    }

    public record FinanceReportResponse(
            String reportType,
            String title,
            String period,
            LocalDate startDate,
            LocalDate endDate,
            FinanceKpisDto summary,
            List<String> columns,
            List<List<String>> rows,
            Map<String, Object> sections
    ) {
    }

    public record FinanceAuditDto(
            Long id,
            String actorName,
            String action,
            String entityType,
            String entityId,
            String beforeJson,
            String afterJson,
            String ipAddress,
            Instant createdAt
    ) {
    }
}
