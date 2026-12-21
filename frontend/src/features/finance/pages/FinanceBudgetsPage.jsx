import * as React from 'react';
import { AlertTriangle, Pencil, Plus } from 'lucide-react';
import { ErrorState } from '@/components/feedback/ErrorState';
import { useToast } from '@/components/feedback/ToastProvider';
import { FormField } from '@/components/forms/FormField';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/Card';
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/Dialog';
import { Input } from '@/components/ui/Input';
import { FinancePageHeader } from '@/features/finance/components/FinancePageHeader';
import { financeSelectClass } from '@/features/finance/components/FinancePeriodToolbar';
import {
  useFinanceBudgets,
  useFinanceExpenseCategories,
  useFinanceMutation,
  useFinanceProjectProfitability,
} from '@/features/finance/hooks/useFinanceQueries';
import { financeService } from '@/features/finance/services/financeService';
import { formatInr } from '@/features/finance/utils/financeFormat';
import { useDocumentTitle } from '@/hooks/useDocumentTitle';

const BUDGET_TYPES = [
  'COMPANY_MONTHLY',
  'COMPANY_ANNUAL',
  'INFRASTRUCTURE',
  'SALARY',
  'MARKETING',
  'PROJECT',
  'OPERATIONAL',
];

export function FinanceBudgetsPage() {
  useDocumentTitle('Budget Management • Finance & Accounts');
  const toast = useToast();
  const [modalOpen, setModalOpen] = React.useState(false);
  const [editing, setEditing] = React.useState(null);
  const now = new Date();
  const defaultMonthStart = new Date(now.getFullYear(), now.getMonth(), 1).toISOString().slice(0, 10);
  const defaultMonthEnd = new Date(now.getFullYear(), now.getMonth() + 1, 0).toISOString().slice(0, 10);

  const [form, setForm] = React.useState({
    name: '',
    budgetType: 'INFRASTRUCTURE',
    categoryCode: '',
    periodKey: now.toISOString().slice(0, 7),
    startDate: defaultMonthStart,
    endDate: defaultMonthEnd,
    allocatedAmount: '',
    projectId: '',
    warningThresholdPct: '80',
    notes: '',
  });

  const budgetsQuery = useFinanceBudgets();
  const categoriesQuery = useFinanceExpenseCategories();
  const projectsQuery = useFinanceProjectProfitability();

  const createMutation = useFinanceMutation((payload) => financeService.createBudget(payload));
  const updateMutation = useFinanceMutation(({ id, payload }) => financeService.updateBudget(id, payload));

  function openNew() {
    setEditing(null);
    setForm({
      name: '',
      budgetType: 'INFRASTRUCTURE',
      categoryCode: '',
      periodKey: now.toISOString().slice(0, 7),
      startDate: defaultMonthStart,
      endDate: defaultMonthEnd,
      allocatedAmount: '',
      projectId: '',
      warningThresholdPct: '80',
      notes: '',
    });
    setModalOpen(true);
  }

  function openEdit(budget) {
    setEditing(budget);
    setForm({
      name: budget.name || '',
      budgetType: budget.budgetType || 'INFRASTRUCTURE',
      categoryCode: budget.categoryCode || '',
      periodKey: budget.periodKey || now.toISOString().slice(0, 7),
      startDate: defaultMonthStart,
      endDate: defaultMonthEnd,
      allocatedAmount: String(budget.allocatedAmount ?? ''),
      projectId: budget.projectId ? String(budget.projectId) : '',
      warningThresholdPct: String(budget.warningThresholdPct ?? 80),
      notes: budget.notes || '',
    });
    setModalOpen(true);
  }

  async function handleSubmit(e) {
    e.preventDefault();
    const payload = {
      ...form,
      categoryCode: form.categoryCode || null,
      projectId: form.projectId ? Number(form.projectId) : null,
      allocatedAmount: Number(form.allocatedAmount),
      warningThresholdPct: Number(form.warningThresholdPct || 80),
    };
    try {
      if (editing) {
        await updateMutation.mutateAsync({ id: editing.id, payload });
        toast.success({ title: 'Budget updated' });
      } else {
        await createMutation.mutateAsync(payload);
        toast.success({ title: 'Budget created' });
      }
      setModalOpen(false);
    } catch (err) {
      toast.error({ title: 'Unable to save budget', description: err?.message });
    }
  }

  return (
    <div className="space-y-6">
      <FinancePageHeader
        title="Budget Management"
        pageLabel="Budgets"
        subtitle="Configure monthly, annual, infrastructure, payroll, marketing, operational, and project spending thresholds with automated overspend alerts."
        action={
          <Button type="button" variant="primary" onClick={openNew}>
            <Plus className="h-4 w-4" />
            <span>Add Budget</span>
          </Button>
        }
      />

      {budgetsQuery.isError ? (
        <ErrorState title="Unable to load budgets" message={budgetsQuery.error?.message} onRetry={() => budgetsQuery.refetch()} />
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {(budgetsQuery.data || []).map((b) => (
            <Card key={b.id}>
              <CardHeader className="pb-2">
                <div className="flex items-center justify-between gap-2">
                  <Badge variant={b.overspent ? 'danger' : b.warningTriggered ? 'warning' : 'success'}>
                    {b.overspent ? 'OVERSPENT' : b.warningTriggered ? 'NEAR LIMIT' : b.budgetType}
                  </Badge>
                  <div className="flex items-center gap-2">
                    <span className="text-xs text-ink-muted">{b.periodKey}</span>
                    <Button type="button" variant="ghost" size="sm" onClick={() => openEdit(b)} aria-label={`Edit ${b.name}`}>
                      <Pencil className="h-3.5 w-3.5" />
                    </Button>
                  </div>
                </div>
                <CardTitle className="mt-2 text-base">{b.name}</CardTitle>
                <CardDescription>{b.projectName || b.categoryCode || b.budgetType}</CardDescription>
              </CardHeader>
              <CardContent className="space-y-3">
                <div className="flex items-center justify-between text-sm">
                  <span>Spent: <strong>{formatInr(b.actualSpent)}</strong></span>
                  <span>Allocated: <strong>{formatInr(b.allocatedAmount)}</strong></span>
                </div>
                <div className="h-2.5 w-full overflow-hidden rounded-full bg-surface-canvas">
                  <div
                    className={`h-full rounded-full ${
                      b.overspent ? 'bg-rose-600' : b.warningTriggered ? 'bg-amber-500' : 'bg-brand-blue'
                    }`}
                    style={{ width: `${Math.min(100, Math.max(0, b.utilizedPercent))}%` }}
                  />
                </div>
                <div className="flex items-center justify-between text-xs text-ink-muted">
                  <span className="flex items-center gap-1">
                    {b.overspent ? <AlertTriangle className="h-3.5 w-3.5 text-rose-600" /> : null}
                    {b.utilizedPercent}% utilized
                  </span>
                  <span>Remaining: {formatInr(b.remainingAmount)}</span>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      <Dialog open={modalOpen} onOpenChange={setModalOpen}>
        <DialogContent className="max-w-lg">
          <DialogHeader><DialogTitle>Create Financial Budget</DialogTitle></DialogHeader>
          <form onSubmit={handleSubmit} className="space-y-3">
            <FormField label="Budget Name" required><Input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} required /></FormField>
            <div className="grid grid-cols-2 gap-3">
              <FormField label="Budget Type" required>
                <select value={form.budgetType} onChange={(e) => setForm({ ...form, budgetType: e.target.value })} className={financeSelectClass + ' w-full'}>
                  {BUDGET_TYPES.map((t) => <option key={t} value={t}>{t}</option>)}
                </select>
              </FormField>
              <FormField label="Category Filter (optional)">
                <select value={form.categoryCode} onChange={(e) => setForm({ ...form, categoryCode: e.target.value })} className={financeSelectClass + ' w-full'}>
                  <option value="">All Categories in Type</option>
                  {(categoriesQuery.data || []).map((c) => <option key={c.code} value={c.code}>{c.label}</option>)}
                </select>
              </FormField>
            </div>
            <div className="grid grid-cols-3 gap-2">
              <FormField label="Period Key" required><Input value={form.periodKey} onChange={(e) => setForm({ ...form, periodKey: e.target.value })} required /></FormField>
              <FormField label="Start Date" required><Input type="date" value={form.startDate} onChange={(e) => setForm({ ...form, startDate: e.target.value })} required /></FormField>
              <FormField label="End Date" required><Input type="date" value={form.endDate} onChange={(e) => setForm({ ...form, endDate: e.target.value })} required /></FormField>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <FormField label="Allocated Amount (INR)" required><Input type="number" step="0.01" min="0.01" value={form.allocatedAmount} onChange={(e) => setForm({ ...form, allocatedAmount: e.target.value })} required /></FormField>
              <FormField label="Warning Threshold (%)"><Input type="number" min="1" max="100" value={form.warningThresholdPct} onChange={(e) => setForm({ ...form, warningThresholdPct: e.target.value })} /></FormField>
            </div>
            {form.budgetType === 'PROJECT' ? (
              <FormField label="Project">
                <select value={form.projectId} onChange={(e) => setForm({ ...form, projectId: e.target.value })} className={financeSelectClass + ' w-full'}>
                  <option value="">Select Project...</option>
                  {(projectsQuery.data || []).map((p) => <option key={p.projectId} value={p.projectId}>{p.projectCode} — {p.projectName}</option>)}
                </select>
              </FormField>
            ) : null}
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setModalOpen(false)}>Cancel</Button>
              <Button type="submit" variant="primary" disabled={createMutation.isPending}>Save Budget</Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
