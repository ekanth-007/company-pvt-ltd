import { http } from '@/services/api/http';

const FINANCE_BASE = '/admin/finance';

function cleanParams(params = {}) {
  const result = {};
  Object.entries(params).forEach(([key, value]) => {
    if (value !== undefined && value !== null && String(value).trim() !== '' && value !== 'ALL') {
      result[key] = value;
    }
  });
  return result;
}

export const REPORT_TYPES = [
  { value: 'DAILY', label: 'Daily Financial Report' },
  { value: 'WEEKLY', label: 'Weekly Financial Report' },
  { value: 'MONTHLY', label: 'Monthly Financial Report' },
  { value: 'QUARTERLY', label: 'Quarterly Financial Report' },
  { value: 'YEARLY', label: 'Yearly Financial Report' },
  { value: 'INCOME_STATEMENT', label: 'Income Statement' },
  { value: 'EXPENSE_STATEMENT', label: 'Expense Statement' },
  { value: 'PROFIT_LOSS', label: 'Profit & Loss Statement' },
  { value: 'CASH_FLOW', label: 'Cash Flow Statement' },
  { value: 'INFRASTRUCTURE_EXPENSE', label: 'Infrastructure Expense Report' },
  { value: 'EMPLOYEE_SALARY', label: 'Employee Salary Report' },
  { value: 'PROJECT_PROFITABILITY', label: 'Project Profitability Report' },
  { value: 'OUTSTANDING_RECEIVABLES', label: 'Outstanding Receivables Report' },
  { value: 'OUTSTANDING_PAYABLES', label: 'Outstanding Payables Report' },
  { value: 'BUDGET_VS_ACTUAL', label: 'Budget vs Actual Report' },
  { value: 'TRANSACTION_HISTORY', label: 'Transaction History Report' },
];

export const PERIOD_OPTIONS = [
  { value: 'DAILY', label: 'Daily (Today)' },
  { value: 'WEEKLY', label: 'Weekly (7 Days)' },
  { value: 'MONTHLY', label: 'Monthly' },
  { value: 'QUARTERLY', label: 'Quarterly' },
  { value: 'YEARLY', label: 'Yearly' },
  { value: 'CUSTOM', label: 'Custom Range' },
];

export const financeService = {
  getOverview: (params) => http.get(`${FINANCE_BASE}/overview`, { params: cleanParams(params) }).then((r) => r.data),

  listIncome: (params) => http.get(`${FINANCE_BASE}/income`, { params: cleanParams(params) }).then((r) => r.data),
  createIncome: (payload) => http.post(`${FINANCE_BASE}/income`, payload).then((r) => r.data),
  reverseIncome: (id, reason) => http.post(`${FINANCE_BASE}/income/${id}/reverse`, { reason }).then((r) => r.data),

  listExpenseCategories: () => http.get(`${FINANCE_BASE}/expense-categories`).then((r) => r.data),
  listExpenses: (params) => http.get(`${FINANCE_BASE}/expenses`, { params: cleanParams(params) }).then((r) => r.data),
  createExpense: (payload) => http.post(`${FINANCE_BASE}/expenses`, payload).then((r) => r.data),
  updateDraftExpense: (id, payload) => http.put(`${FINANCE_BASE}/expenses/${id}`, payload).then((r) => r.data),
  approveExpense: (id) => http.post(`${FINANCE_BASE}/expenses/${id}/approve`).then((r) => r.data),
  payExpense: (id, payload) => http.post(`${FINANCE_BASE}/expenses/${id}/pay`, payload).then((r) => r.data),
  reverseExpense: (id, reason) => http.post(`${FINANCE_BASE}/expenses/${id}/reverse`, { reason }).then((r) => r.data),

  getInfrastructure: () => http.get(`${FINANCE_BASE}/infrastructure`).then((r) => r.data),

  getPayroll: (payMonth) => http.get(`${FINANCE_BASE}/payroll`, { params: cleanParams({ payMonth }) }).then((r) => r.data),
  upsertCompensation: (employeeId, payload) =>
    http.put(`${FINANCE_BASE}/payroll/compensation/${employeeId}`, payload).then((r) => r.data),
  generatePayroll: (payload) => http.post(`${FINANCE_BASE}/payroll/generate`, payload).then((r) => r.data),
  payPayroll: (payrollId, payload) => http.post(`${FINANCE_BASE}/payroll/${payrollId}/pay`, payload).then((r) => r.data),

  listAccounts: () => http.get(`${FINANCE_BASE}/accounts`).then((r) => r.data),
  createAccount: (payload) => http.post(`${FINANCE_BASE}/accounts`, payload).then((r) => r.data),
  transferBetweenAccounts: (payload) => http.post(`${FINANCE_BASE}/accounts/transfer`, payload).then((r) => r.data),
  reconcileAccount: (accountId, payload) =>
    http.post(`${FINANCE_BASE}/accounts/${accountId}/reconcile`, payload).then((r) => r.data),
  listAccountTransactions: (accountId) =>
    http.get(`${FINANCE_BASE}/accounts/${accountId}/transactions`).then((r) => r.data),

  getCashFlow: (params) => http.get(`${FINANCE_BASE}/cash-flow`, { params: cleanParams(params) }).then((r) => r.data),
  getProfitLoss: (params) => http.get(`${FINANCE_BASE}/profit-loss`, { params: cleanParams(params) }).then((r) => r.data),

  listProjects: () => http.get(`${FINANCE_BASE}/projects`).then((r) => r.data),
  getProjectDetail: (projectId) => http.get(`${FINANCE_BASE}/projects/${projectId}`).then((r) => r.data),

  listBudgets: () => http.get(`${FINANCE_BASE}/budgets`).then((r) => r.data),
  createBudget: (payload) => http.post(`${FINANCE_BASE}/budgets`, payload).then((r) => r.data),
  updateBudget: (budgetId, payload) => http.put(`${FINANCE_BASE}/budgets/${budgetId}`, payload).then((r) => r.data),

  listLedger: (params) => http.get(`${FINANCE_BASE}/ledger`, { params: cleanParams(params) }).then((r) => r.data),
  generateReport: (params) => http.get(`${FINANCE_BASE}/reports`, { params: cleanParams(params) }).then((r) => r.data),
  listAuditLogs: () => http.get(`${FINANCE_BASE}/audit-logs`).then((r) => r.data),

  uploadAttachment: (entityType, entityId, file) => {
    const fd = new FormData();
    fd.append('entityType', entityType);
    fd.append('entityId', String(entityId));
    fd.append('file', file);
    return http
      .post(`${FINANCE_BASE}/attachments`, fd, {
        headers: { 'Content-Type': 'multipart/form-data' },
      })
      .then((r) => r.data);
  },
  listAttachments: (entityType, entityId) =>
    http.get(`${FINANCE_BASE}/attachments`, { params: { entityType, entityId } }).then((r) => r.data),

  async downloadAttachment(attachmentId, fileName = 'attachment') {
    const response = await http.get(`${FINANCE_BASE}/attachments/${attachmentId}/download`, {
      responseType: 'blob',
    });
    triggerBlobDownload(response.data, fileName);
  },

  async exportReport({ reportType, period, startDate, endDate, format = 'PDF' }) {
    const response = await http.get(`${FINANCE_BASE}/reports/export`, {
      params: cleanParams({ reportType, period, startDate, endDate, format }),
      responseType: 'blob',
    });
    const ext = String(format).toUpperCase() === 'EXCEL' ? 'xlsx' : 'pdf';
    const fileName = `${String(reportType || 'financial-report').toLowerCase()}.${ext}`;
    triggerBlobDownload(response.data, fileName);
  },
};

function triggerBlobDownload(blobData, fileName) {
  const blob = blobData instanceof Blob ? blobData : new Blob([blobData]);
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = fileName;
  document.body.appendChild(link);
  link.click();
  link.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}
