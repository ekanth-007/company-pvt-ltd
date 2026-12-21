import * as React from 'react';
import { CheckCircle2, CreditCard, Edit3, Paperclip, Plus, RotateCcw, Search } from 'lucide-react';
import { ErrorState } from '@/components/feedback/ErrorState';
import { useToast } from '@/components/feedback/ToastProvider';
import { FormField } from '@/components/forms/FormField';
import { DataTable } from '@/components/tables/DataTable';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/Card';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/Dialog';
import { Input } from '@/components/ui/Input';
import { FinanceAttachmentsDialog } from '@/features/finance/components/FinanceAttachmentsDialog';
import { FinancePageHeader } from '@/features/finance/components/FinancePageHeader';
import { financeSelectClass } from '@/features/finance/components/FinancePeriodToolbar';
import {
  useFinanceAccounts,
  useFinanceExpenseCategories,
  useFinanceExpenses,
  useFinanceMutation,
  useFinanceProjectProfitability,
} from '@/features/finance/hooks/useFinanceQueries';
import { financeService } from '@/features/finance/services/financeService';
import { formatInr, statusBadgeVariant } from '@/features/finance/utils/financeFormat';
import { useDocumentTitle } from '@/hooks/useDocumentTitle';

const EMPTY_EXPENSE_FORM = {
  categoryCode: 'CLOUD_HOSTING',
  title: '',
  vendorName: '',
  vendorInvoiceNo: '',
  projectId: '',
  providerName: '',
  serviceType: '',
  expenseDate: new Date().toISOString().slice(0, 10),
  dueDate: '',
  amount: '',
  recurring: false,
  recurrenceCycle: 'MONTHLY',
  nextRenewalDate: '',
  markApproved: false,
  notes: '',
};

export function FinanceExpensesPage() {
  useDocumentTitle('Expense Management • Finance & Accounts');
  const toast = useToast();
  const [search, setSearch] = React.useState('');
  const [categoryFilter, setCategoryFilter] = React.useState('ALL');
  const [statusFilter, setStatusFilter] = React.useState('ALL');
  const [modalOpen, setModalOpen] = React.useState(false);
  const [editingExpense, setEditingExpense] = React.useState(null);
  const [payTarget, setPayTarget] = React.useState(null);
  const [reverseTarget, setReverseTarget] = React.useState(null);
  const [reverseReason, setReverseReason] = React.useState('');
  const [attachmentTarget, setAttachmentTarget] = React.useState(null);

  const [form, setForm] = React.useState(EMPTY_EXPENSE_FORM);
  const [payForm, setPayForm] = React.useState({
    paymentAccountId: '',
    paymentMethod: 'Bank Transfer',
    referenceNumber: '',
  });

  const categoriesQuery = useFinanceExpenseCategories();
  const expensesQuery = useFinanceExpenses({ search, categoryCode: categoryFilter, status: statusFilter });
  const accountsQuery = useFinanceAccounts();
  const projectsQuery = useFinanceProjectProfitability();

  const createMutation = useFinanceMutation((payload) => financeService.createExpense(payload));
  const updateMutation = useFinanceMutation(({ id, payload }) => financeService.updateDraftExpense(id, payload));
  const approveMutation = useFinanceMutation((id) => financeService.approveExpense(id));
  const payMutation = useFinanceMutation(({ id, payload }) => financeService.payExpense(id, payload));
  const reverseMutation = useFinanceMutation(({ id, reason }) => financeService.reverseExpense(id, reason));

  const cashAccounts = (accountsQuery.data || []).filter((a) => a.cashAccount);

  function openCreate() {
    setEditingExpense(null);
    setForm(EMPTY_EXPENSE_FORM);
    setModalOpen(true);
  }

  function openEditDraft(row) {
    setEditingExpense(row);
    setForm({
      categoryCode: row.categoryCode,
      title: row.title,
      vendorName: row.vendorName || '',
      vendorInvoiceNo: row.vendorInvoiceNo || '',
      projectId: row.projectId ? String(row.projectId) : '',
      providerName: row.providerName || '',
      serviceType: row.serviceType || '',
      expenseDate: row.expenseDate,
      dueDate: row.dueDate || '',
      amount: String(row.amount),
      recurring: Boolean(row.recurring),
      recurrenceCycle: row.recurrenceCycle || 'MONTHLY',
      nextRenewalDate: row.nextRenewalDate || '',
      markApproved: false,
      notes: row.notes || '',
    });
    setModalOpen(true);
  }

  async function handleSaveExpense(e) {
    e.preventDefault();
    const payload = {
      ...form,
      projectId: form.projectId ? Number(form.projectId) : null,
      dueDate: form.dueDate || null,
      nextRenewalDate: form.recurring && form.nextRenewalDate ? form.nextRenewalDate : null,
      amount: Number(form.amount),
    };
    try {
      if (editingExpense) {
        await updateMutation.mutateAsync({ id: editingExpense.id, payload });
        toast.success({ title: 'Draft updated' });
      } else {
        await createMutation.mutateAsync(payload);
        toast.success({ title: 'Expense recorded' });
      }
      setModalOpen(false);
    } catch (err) {
      toast.error({ title: 'Unable to save expense', description: err?.message || 'Validation failed.' });
    }
  }

  async function handleApprove(row) {
    try {
      await approveMutation.mutateAsync(row.id);
      toast.success({ title: 'Expense approved', description: `${row.expenseNumber} accrued to payable ledger.` });
    } catch (err) {
      toast.error({ title: 'Approval failed', description: err?.message });
    }
  }

  async function handlePaySubmit(e) {
    e.preventDefault();
    if (!payTarget) return;
    try {
      await payMutation.mutateAsync({
        id: payTarget.id,
        payload: {
          paymentAccountId: payForm.paymentAccountId ? Number(payForm.paymentAccountId) : null,
          paymentMethod: payForm.paymentMethod,
          referenceNumber: payForm.referenceNumber || null,
        },
      });
      toast.success({ title: 'Expense paid', description: 'Cash balance and payable ledger updated.' });
      setPayTarget(null);
    } catch (err) {
      toast.error({ title: 'Payment failed', description: err?.message });
    }
  }

  async function handleReverse() {
    if (!reverseTarget) return;
    try {
      await reverseMutation.mutateAsync({ id: reverseTarget.id, reason: reverseReason });
      toast.success({ title: 'Expense reversed', description: 'Offsetting reversal journal entry created.' });
      setReverseTarget(null);
      setReverseReason('');
    } catch (err) {
      toast.error({ title: 'Reversal rejected', description: err?.message });
    }
  }

  const columns = [
    {
      key: 'expenseNumber',
      header: 'Expense #',
      render: (row) => (
        <div>
          <p className="font-semibold text-navy-950">{row.expenseNumber}</p>
          <p className="text-xs text-ink-muted">{row.expenseDate}</p>
        </div>
      ),
    },
    {
      key: 'title',
      header: 'Details & Category',
      render: (row) => (
        <div>
          <p className="font-medium text-navy-950">{row.title}</p>
          <p className="text-xs text-ink-muted">
            {row.categoryLabel} {row.vendorName ? `• ${row.vendorName}` : ''} {row.projectName ? `• ${row.projectName}` : ''}
          </p>
        </div>
      ),
    },
    {
      key: 'amount',
      header: 'Amount',
      render: (row) => (
        <div>
          <p className="font-semibold text-navy-950">{formatInr(row.amount)}</p>
          {Number(row.balanceUnpaid) > 0 && row.approvalStatus === 'APPROVED' ? (
            <p className="text-xs text-amber-700">Unpaid: {formatInr(row.balanceUnpaid)}</p>
          ) : null}
        </div>
      ),
    },
    {
      key: 'approvalStatus',
      header: 'Status',
      render: (row) => (
        <div className="flex flex-wrap gap-1">
          <Badge variant={statusBadgeVariant(row.approvalStatus)}>{row.approvalStatus}</Badge>
          <Badge variant={statusBadgeVariant(row.paymentStatus)}>{row.paymentStatus}</Badge>
        </div>
      ),
    },
    {
      key: 'actions',
      header: 'Workflow',
      render: (row) => (
        <div className="flex flex-wrap gap-1.5">
          {row.approvalStatus === 'DRAFT' ? (
            <>
              <Button type="button" size="sm" variant="outline" onClick={() => openEditDraft(row)}>
                <Edit3 className="h-3.5 w-3.5" />
                <span>Edit</span>
              </Button>
              <Button type="button" size="sm" variant="primary" onClick={() => handleApprove(row)}>
                <CheckCircle2 className="h-3.5 w-3.5" />
                <span>Approve</span>
              </Button>
            </>
          ) : null}
          {row.approvalStatus === 'APPROVED' && row.paymentStatus !== 'PAID' ? (
            <Button
              type="button"
              size="sm"
              variant="primary"
              onClick={() => {
                setPayTarget(row);
                setPayForm({ paymentAccountId: '', paymentMethod: 'Bank Transfer', referenceNumber: '' });
              }}
            >
              <CreditCard className="h-3.5 w-3.5" />
              <span>Pay</span>
            </Button>
          ) : null}
          <Button type="button" size="sm" variant="outline" onClick={() => setAttachmentTarget(row)}>
            <Paperclip className="h-3.5 w-3.5" />
            <span>Receipt</span>
          </Button>
          {row.approvalStatus === 'APPROVED' || row.approvalStatus === 'POSTED' ? (
            <Button type="button" size="sm" variant="outline" onClick={() => setReverseTarget(row)}>
              <RotateCcw className="h-3.5 w-3.5" />
              <span>Reverse</span>
            </Button>
          ) : null}
        </div>
      ),
    },
  ];

  return (
    <div className="space-y-6">
      <FinancePageHeader
        title="Expense Management"
        pageLabel="Expense Management"
        subtitle="18 business expense categories with Draft editing, Approval accrual, Cash disbursement, Receipts, and Reversals."
        action={
          <Button type="button" variant="primary" onClick={openCreate}>
            <Plus className="h-4 w-4" aria-hidden="true" />
            <span>Add Expense</span>
          </Button>
        }
      />

      <Card>
        <CardContent className="flex flex-wrap items-center gap-3 p-4">
          <div className="relative flex-1 min-w-[200px]">
            <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-ink-muted" />
            <Input placeholder="Search title, vendor, expense #..." value={search} onChange={(e) => setSearch(e.target.value)} className="pl-9" />
          </div>
          <select value={categoryFilter} onChange={(e) => setCategoryFilter(e.target.value)} className={financeSelectClass}>
            <option value="ALL">All 18 Categories</option>
            {(categoriesQuery.data || []).map((c) => (
              <option key={c.code} value={c.code}>{c.label}</option>
            ))}
          </select>
          <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)} className={financeSelectClass}>
            <option value="ALL">All Statuses</option>
            {['DRAFT', 'APPROVED', 'POSTED', 'REVERSED', 'UNPAID', 'PAID'].map((st) => (
              <option key={st} value={st}>{st}</option>
            ))}
          </select>
        </CardContent>
      </Card>

      {expensesQuery.isError ? (
        <ErrorState title="Unable to load expenses" message={expensesQuery.error?.message} onRetry={() => expensesQuery.refetch()} />
      ) : (
        <Card>
          <CardHeader>
            <CardTitle>Company Expenses</CardTitle>
            <CardDescription>{(expensesQuery.data || []).length} records</CardDescription>
          </CardHeader>
          <CardContent>
            <DataTable columns={columns} data={expensesQuery.data || []} loading={expensesQuery.isLoading} />
          </CardContent>
        </Card>
      )}

      <Dialog open={modalOpen} onOpenChange={setModalOpen}>
        <DialogContent className="max-w-xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>{editingExpense ? `Edit Draft ${editingExpense.expenseNumber}` : 'Create Expense'}</DialogTitle>
            <DialogDescription>Posted expenses use offsetting reversals instead of hard deletion.</DialogDescription>
          </DialogHeader>
          <form onSubmit={handleSaveExpense} className="space-y-3">
            <div className="grid grid-cols-2 gap-3">
              <FormField label="Category" required>
                <select value={form.categoryCode} onChange={(e) => setForm({ ...form, categoryCode: e.target.value })} className={financeSelectClass + ' w-full'}>
                  {(categoriesQuery.data || []).map((c) => (
                    <option key={c.code} value={c.code}>{c.label}</option>
                  ))}
                </select>
              </FormField>
              <FormField label="Amount (INR)" required>
                <Input type="number" step="0.01" min="0.01" value={form.amount} onChange={(e) => setForm({ ...form, amount: e.target.value })} required />
              </FormField>
            </div>
            <FormField label="Title" required>
              <Input value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} required />
            </FormField>
            <div className="grid grid-cols-2 gap-3">
              <FormField label="Vendor Name">
                <Input value={form.vendorName} onChange={(e) => setForm({ ...form, vendorName: e.target.value })} />
              </FormField>
              <FormField label="Cloud Provider / Platform">
                <Input placeholder="AWS, GCP, Vercel, GoDaddy..." value={form.providerName} onChange={(e) => setForm({ ...form, providerName: e.target.value })} />
              </FormField>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <FormField label="Expense Date" required>
                <Input type="date" value={form.expenseDate} onChange={(e) => setForm({ ...form, expenseDate: e.target.value })} required />
              </FormField>
              <FormField label="Project Allocation">
                <select value={form.projectId} onChange={(e) => setForm({ ...form, projectId: e.target.value })} className={financeSelectClass + ' w-full'}>
                  <option value="">Company Overhead</option>
                  {(projectsQuery.data || []).map((p) => (
                    <option key={p.projectId} value={p.projectId}>{p.projectCode} — {p.projectName}</option>
                  ))}
                </select>
              </FormField>
            </div>
            <label className="flex items-center gap-2 text-sm text-navy-950">
              <input type="checkbox" checked={form.recurring} onChange={(e) => setForm({ ...form, recurring: e.target.checked })} />
              <span>Recurring Subscription / Infrastructure Renewal</span>
            </label>
            {form.recurring ? (
              <div className="grid grid-cols-2 gap-3">
                <FormField label="Cycle">
                  <select value={form.recurrenceCycle} onChange={(e) => setForm({ ...form, recurrenceCycle: e.target.value })} className={financeSelectClass + ' w-full'}>
                    <option value="MONTHLY">MONTHLY</option>
                    <option value="QUARTERLY">QUARTERLY</option>
                    <option value="YEARLY">YEARLY</option>
                  </select>
                </FormField>
                <FormField label="Next Renewal Date">
                  <Input type="date" value={form.nextRenewalDate} onChange={(e) => setForm({ ...form, nextRenewalDate: e.target.value })} />
                </FormField>
              </div>
            ) : null}
            {!editingExpense ? (
              <label className="flex items-center gap-2 text-sm text-navy-950">
                <input type="checkbox" checked={form.markApproved} onChange={(e) => setForm({ ...form, markApproved: e.target.checked })} />
                <span>Immediately approve & accrue to ledger</span>
              </label>
            ) : null}
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setModalOpen(false)}>Cancel</Button>
              <Button type="submit" variant="primary" disabled={createMutation.isPending || updateMutation.isPending}>
                Save Expense
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      <Dialog open={Boolean(payTarget)} onOpenChange={(o) => !o && setPayTarget(null)}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Pay Approved Expense</DialogTitle>
            <DialogDescription>
              Disburse <strong>{formatInr(payTarget?.balanceUnpaid || payTarget?.amount)}</strong> for {payTarget?.expenseNumber}.
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handlePaySubmit} className="space-y-3">
            <FormField label="Pay From Account">
              <select value={payForm.paymentAccountId} onChange={(e) => setPayForm({ ...payForm, paymentAccountId: e.target.value })} className={financeSelectClass + ' w-full'}>
                <option value="">Default Bank Account</option>
                {cashAccounts.map((acc) => (
                  <option key={acc.id} value={acc.id}>{acc.name} ({formatInr(acc.currentBalance)})</option>
                ))}
              </select>
            </FormField>
            <FormField label="Payment Method" required>
              <Input value={payForm.paymentMethod} onChange={(e) => setPayForm({ ...payForm, paymentMethod: e.target.value })} required />
            </FormField>
            <FormField label="Reference / UTR">
              <Input value={payForm.referenceNumber} onChange={(e) => setPayForm({ ...payForm, referenceNumber: e.target.value })} />
            </FormField>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setPayTarget(null)}>Cancel</Button>
              <Button type="submit" variant="primary" disabled={payMutation.isPending}>Confirm Payment</Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      <Dialog open={Boolean(reverseTarget)} onOpenChange={(o) => !o && setReverseTarget(null)}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Reverse Expense</DialogTitle>
            <DialogDescription>Enter audit reason for reversing {reverseTarget?.expenseNumber}.</DialogDescription>
          </DialogHeader>
          <Input placeholder="Reason..." value={reverseReason} onChange={(e) => setReverseReason(e.target.value)} />
          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => setReverseTarget(null)}>Cancel</Button>
            <Button type="button" variant="danger" onClick={handleReverse} disabled={reverseReason.trim().length < 3}>
              Confirm Reversal
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <FinanceAttachmentsDialog
        open={Boolean(attachmentTarget)}
        onOpenChange={(o) => !o && setAttachmentTarget(null)}
        entityType="EXPENSE"
        entityId={attachmentTarget?.id}
        title={attachmentTarget?.expenseNumber}
      />
    </div>
  );
}
