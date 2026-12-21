package com.friendship.modules.finance.service;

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
import java.time.LocalDate;
import java.util.List;
import java.util.Map;
import org.springframework.web.multipart.MultipartFile;

public interface FinanceManagementService {

    FinanceOverviewResponse getOverview(String period, LocalDate startDate, LocalDate endDate);

    List<IncomeRecordDto> listIncome(String search, String status, String sourceType, LocalDate startDate, LocalDate endDate);

    IncomeRecordDto createManualIncome(IncomeCreateRequest request, String ipAddress);

    IncomeRecordDto reverseIncome(Long incomeId, ReversalRequest request, String ipAddress);

    List<ExpenseCategoryEntity> listExpenseCategories();

    List<ExpenseRecordDto> listExpenses(String search, String categoryCode, String status, LocalDate startDate, LocalDate endDate);

    ExpenseRecordDto createExpense(ExpenseRecordUpsertRequest request, String ipAddress);

    ExpenseRecordDto updateDraftExpense(Long expenseId, ExpenseRecordUpsertRequest request, String ipAddress);

    ExpenseRecordDto approveExpense(Long expenseId, String ipAddress);

    ExpenseRecordDto payExpense(Long expenseId, PayExpenseRequest request, String ipAddress);

    ExpenseRecordDto reverseExpense(Long expenseId, ReversalRequest request, String ipAddress);

    InfrastructureOverviewDto getInfrastructureOverview();

    Map<String, Object> getPayrollDashboard(String payMonth);

    EmployeeCompensationDto upsertCompensation(Long employeeId, EmployeeCompensationRequest request, String ipAddress);

    PayrollEntryDto generatePayroll(GeneratePayrollRequest request, String ipAddress);

    PayrollEntryDto payPayroll(Long payrollId, PayPayrollRequest request, String ipAddress);

    List<FinanceAccountDto> listAccounts();

    FinanceAccountDto createAccount(FinancialAccountCreateRequest request, String ipAddress);

    FinanceTransactionDto transferBetweenAccounts(AccountTransferRequest request, String ipAddress);

    FinancialReconciliation reconcileAccount(Long accountId, ReconcileAccountRequest request, String ipAddress);

    List<FinanceTransactionDto> listAccountTransactions(Long accountId);

    Map<String, Object> getCashFlowStatement(String period, LocalDate startDate, LocalDate endDate);

    Map<String, Object> getProfitAndLossStatement(String period, LocalDate startDate, LocalDate endDate);

    List<ProjectProfitabilityDto> listProjectProfitability();

    ProjectProfitabilityDto getProjectProfitabilityDetail(Long projectId);

    List<BudgetStatusDto> listBudgets();

    BudgetStatusDto createBudget(FinancialBudgetUpsertRequest request, String ipAddress);

    BudgetStatusDto updateBudget(Long budgetId, FinancialBudgetUpsertRequest request, String ipAddress);

    List<FinanceTransactionDto> listLedgerTransactions(LocalDate startDate, LocalDate endDate, String type);

    FinanceReportResponse generateReport(String reportType, String period, LocalDate startDate, LocalDate endDate);

    List<FinanceAuditDto> listAuditLogs();

    FinancialAttachment uploadAttachment(String entityType, Long entityId, MultipartFile file, String ipAddress);

    List<FinancialAttachment> listAttachments(String entityType, Long entityId);

    FinancialAttachment getAttachment(Long attachmentId);
}
