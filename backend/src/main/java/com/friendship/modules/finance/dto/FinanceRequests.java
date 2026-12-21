package com.friendship.modules.finance.dto;

import com.friendship.modules.finance.enums.FinanceBudgetType;
import com.friendship.modules.finance.enums.IncomeSourceType;
import com.friendship.modules.finance.enums.IncomeStatus;
import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;
import java.math.BigDecimal;
import java.time.LocalDate;

public final class FinanceRequests {

    private FinanceRequests() {
    }

    public record IncomeCreateRequest(
            @NotNull(message = "Income source type is required.")
            IncomeSourceType sourceType,
            @NotBlank(message = "Title is required.")
            @Size(max = 200)
            String title,
            Long organizationId,
            Long projectId,
            Long invoiceId,
            Long accountId,
            @NotNull(message = "Amount is required.")
            @DecimalMin(value = "0.01", message = "Amount must be greater than zero.")
            BigDecimal amount,
            @NotBlank(message = "Payment method is required.")
            @Size(max = 80)
            String paymentMethod,
            @Size(max = 120)
            String transactionReference,
            @NotNull(message = "Income date is required.")
            LocalDate incomeDate,
            IncomeStatus status,
            @Size(max = 2000)
            String notes
    ) {
    }

    public record ExpenseRecordUpsertRequest(
            @NotBlank(message = "Expense category is required.")
            @Size(max = 60)
            String categoryCode,
            @NotBlank(message = "Expense title is required.")
            @Size(max = 200)
            String title,
            @Size(max = 160)
            String vendorName,
            @Size(max = 100)
            String vendorInvoiceNo,
            Long projectId,
            @Size(max = 120)
            String providerName,
            @Size(max = 80)
            String serviceType,
            @NotNull(message = "Expense date is required.")
            LocalDate expenseDate,
            LocalDate dueDate,
            @NotNull(message = "Amount is required.")
            @DecimalMin(value = "0.01", message = "Expense amount must be greater than zero.")
            BigDecimal amount,
            Boolean recurring,
            @Size(max = 24)
            String recurrenceCycle,
            LocalDate nextRenewalDate,
            Boolean markApproved,
            Boolean markPaid,
            Long paymentAccountId,
            @Size(max = 80)
            String paymentMethod,
            @Size(max = 2000)
            String notes
    ) {
    }

    public record PayExpenseRequest(
            Long paymentAccountId,
            @NotBlank(message = "Payment method is required.")
            String paymentMethod,
            @DecimalMin(value = "0.01")
            BigDecimal amount,
            LocalDate paymentDate,
            @Size(max = 120)
            String referenceNumber
    ) {
    }

    public record ReversalRequest(
            @NotBlank(message = "Reason is required for audit reversal.")
            @Size(min = 3, max = 500)
            String reason
    ) {
    }

    public record EmployeeCompensationRequest(
            @NotNull(message = "Base salary is required.")
            @DecimalMin(value = "0.00")
            BigDecimal baseSalary,
            @DecimalMin(value = "0.00")
            BigDecimal defaultAllowances,
            @DecimalMin(value = "0.00")
            BigDecimal defaultDeductions,
            @NotNull(message = "Effective date is required.")
            LocalDate effectiveFrom,
            @Size(max = 60)
            String bankAccountMasked,
            @Size(max = 500)
            String notes
    ) {
    }

    public record GeneratePayrollRequest(
            @NotBlank(message = "Pay month (YYYY-MM) is required.")
            @Pattern(regexp = "\\d{4}-\\d{2}", message = "Pay month must be formatted YYYY-MM.")
            String payMonth,
            @NotNull(message = "Employee ID is required.")
            Long employeeId,
            @DecimalMin(value = "0.00")
            BigDecimal bonus,
            @DecimalMin(value = "0.00")
            BigDecimal allowances,
            @DecimalMin(value = "0.00")
            BigDecimal deductions,
            Long projectId,
            @Size(max = 500)
            String notes
    ) {
    }

    public record PayPayrollRequest(
            Long paymentAccountId,
            @NotBlank(message = "Payment method is required.")
            String paymentMethod,
            LocalDate paymentDate,
            @Size(max = 120)
            String transactionReference
    ) {
    }

    public record FinancialAccountCreateRequest(
            @NotBlank(message = "Account code is required.")
            @Size(max = 32)
            String accountCode,
            @NotBlank(message = "Account name is required.")
            @Size(max = 150)
            String name,
            @NotBlank(message = "Subtype is required (BANK, CASH, PAYMENT_GATEWAY_CLEARING, OTHER).")
            String accountSubtype,
            @Size(max = 150)
            String institutionName,
            @Size(max = 16)
            String accountLast4,
            @NotNull(message = "Opening balance is required.")
            @DecimalMin(value = "0.00")
            BigDecimal openingBalance,
            @Size(max = 500)
            String notes
    ) {
    }

    public record AccountTransferRequest(
            @NotNull(message = "Source account is required.")
            Long fromAccountId,
            @NotNull(message = "Destination account is required.")
            Long toAccountId,
            @NotNull(message = "Transfer amount is required.")
            @DecimalMin(value = "0.01")
            BigDecimal amount,
            LocalDate transferDate,
            @Size(max = 300)
            String description
    ) {
    }

    public record ReconcileAccountRequest(
            @NotNull(message = "Statement date is required.")
            LocalDate statementDate,
            @NotNull(message = "Statement balance is required.")
            BigDecimal statementBalance,
            @Size(max = 500)
            String notes
    ) {
    }

    public record FinancialBudgetUpsertRequest(
            @NotBlank(message = "Budget name is required.")
            @Size(max = 150)
            String name,
            @NotNull(message = "Budget type is required.")
            FinanceBudgetType budgetType,
            @Size(max = 60)
            String categoryCode,
            @NotBlank(message = "Period key (e.g. 2026-12 or 2026) is required.")
            @Size(max = 20)
            String periodKey,
            Long projectId,
            @NotNull(message = "Allocated amount is required.")
            @DecimalMin(value = "0.01")
            BigDecimal allocatedAmount,
            @Min(1)
            @Max(100)
            Integer warningThresholdPct,
            @Size(max = 500)
            String notes
    ) {
    }
}
