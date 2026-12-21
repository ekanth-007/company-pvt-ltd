import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { financeService } from '@/features/finance/services/financeService';
import { queryKeys } from '@/lib/constants/queryKeys';

export const FINANCE_QUERY_KEYS = Object.freeze({
  all: queryKeys.feature('admin-finance'),
});

function shouldRetryFinance(failureCount, error) {
  if (error?.isUnauthorized || error?.isForbidden || error?.status === 404) {
    return false;
  }
  return failureCount < 1;
}

export function useFinanceOverview(params = {}) {
  return useQuery({
    queryKey: ['admin-finance', 'overview', params],
    queryFn: () => financeService.getOverview(params),
    retry: shouldRetryFinance,
  });
}

export function useFinanceIncome(params = {}) {
  return useQuery({
    queryKey: ['admin-finance', 'income', params],
    queryFn: () => financeService.listIncome(params),
    retry: shouldRetryFinance,
  });
}

export function useFinanceExpenseCategories() {
  return useQuery({
    queryKey: ['admin-finance', 'expense-categories'],
    queryFn: () => financeService.listExpenseCategories(),
    retry: shouldRetryFinance,
  });
}

export function useFinanceExpenses(params = {}) {
  return useQuery({
    queryKey: ['admin-finance', 'expenses', params],
    queryFn: () => financeService.listExpenses(params),
    retry: shouldRetryFinance,
  });
}

export function useFinanceInfrastructure() {
  return useQuery({
    queryKey: ['admin-finance', 'infrastructure'],
    queryFn: () => financeService.getInfrastructure(),
    retry: shouldRetryFinance,
  });
}

export function useFinancePayroll(payMonth) {
  return useQuery({
    queryKey: ['admin-finance', 'payroll', payMonth || 'CURRENT'],
    queryFn: () => financeService.getPayroll(payMonth),
    retry: shouldRetryFinance,
  });
}

export function useFinanceAccounts() {
  return useQuery({
    queryKey: ['admin-finance', 'accounts'],
    queryFn: () => financeService.listAccounts(),
    retry: shouldRetryFinance,
  });
}

export function useFinanceCashFlow(params = {}) {
  return useQuery({
    queryKey: ['admin-finance', 'cash-flow', params],
    queryFn: () => financeService.getCashFlow(params),
    retry: shouldRetryFinance,
  });
}

export function useFinanceProfitLoss(params = {}) {
  return useQuery({
    queryKey: ['admin-finance', 'profit-loss', params],
    queryFn: () => financeService.getProfitLoss(params),
    retry: shouldRetryFinance,
  });
}

export function useFinanceProjectProfitability() {
  return useQuery({
    queryKey: ['admin-finance', 'projects'],
    queryFn: () => financeService.listProjects(),
    retry: shouldRetryFinance,
  });
}

export function useFinanceBudgets() {
  return useQuery({
    queryKey: ['admin-finance', 'budgets'],
    queryFn: () => financeService.listBudgets(),
    retry: shouldRetryFinance,
  });
}

export function useFinanceLedger(params = {}) {
  return useQuery({
    queryKey: ['admin-finance', 'ledger', params],
    queryFn: () => financeService.listLedger(params),
    retry: shouldRetryFinance,
  });
}

export function useFinanceReport(params = {}) {
  return useQuery({
    queryKey: ['admin-finance', 'report', params],
    queryFn: () => financeService.generateReport(params),
    retry: shouldRetryFinance,
  });
}

export function useFinanceAuditLogs() {
  return useQuery({
    queryKey: ['admin-finance', 'audit-logs'],
    queryFn: () => financeService.listAuditLogs(),
    retry: shouldRetryFinance,
  });
}

export function useFinanceInvalidate() {
  const queryClient = useQueryClient();
  return () => queryClient.invalidateQueries({ queryKey: ['admin-finance'] });
}

export function useFinanceMutation(mutationFn) {
  const invalidate = useFinanceInvalidate();
  return useMutation({
    mutationFn,
    onSuccess: () => {
      invalidate();
    },
  });
}
