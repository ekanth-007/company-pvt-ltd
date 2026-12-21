import * as React from 'react';
import { Paperclip, Plus, RotateCcw, Search } from 'lucide-react';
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
  useFinanceIncome,
  useFinanceMutation,
  useFinanceProjectProfitability,
} from '@/features/finance/hooks/useFinanceQueries';
import { financeService } from '@/features/finance/services/financeService';
import { formatInr, statusBadgeVariant } from '@/features/finance/utils/financeFormat';
import { useDocumentTitle } from '@/hooks/useDocumentTitle';

const INCOME_SOURCES = [
  'CLIENT_PAYMENT',
  'PROJECT_PAYMENT',
  'ADVANCE',
  'MILESTONE',
  'MAINTENANCE',
  'SUBSCRIPTION',
  'OTHER',
];

export function FinanceIncomePage() {
  useDocumentTitle('Income Management • Finance & Accounts');
  const toast = useToast();
  const [search, setSearch] = React.useState('');
  const [statusFilter, setStatusFilter] = React.useState('ALL');
  const [sourceFilter, setSourceFilter] = React.useState('ALL');
  const [createOpen, setCreateOpen] = React.useState(false);
  const [reverseTarget, setReverseTarget] = React.useState(null);
  const [reverseReason, setReverseReason] = React.useState('');
  const [attachmentTarget, setAttachmentTarget] = React.useState(null);

  const [form, setForm] = React.useState({
    sourceType: 'PROJECT_PAYMENT',
    title: '',
    projectId: '',
    accountId: '',
    amount: '',
    paymentMethod: 'Bank Transfer',
    transactionReference: '',
    incomeDate: new Date().toISOString().slice(0, 10),
    status: 'PAID',
    notes: '',
  });

  const incomeQuery = useFinanceIncome({ search, status: statusFilter, sourceType: sourceFilter });
  const accountsQuery = useFinanceAccounts();
  const projectsQuery = useFinanceProjectProfitability();

  const createMutation = useFinanceMutation((payload) => financeService.createIncome(payload));
  const reverseMutation = useFinanceMutation(({ id, reason }) => financeService.reverseIncome(id, reason));

  const cashAccounts = (accountsQuery.data || []).filter((a) => a.cashAccount);

  async function handleCreateSubmit(e) {
    e.preventDefault();
    try {
      await createMutation.mutateAsync({
        ...form,
        projectId: form.projectId ? Number(form.projectId) : null,
        accountId: form.accountId ? Number(form.accountId) : null,
        amount: Number(form.amount),
      });
      toast.success({ title: 'Income recorded', description: 'Posted cleanly to central double-entry ledger.' });
      setCreateOpen(false);
      setForm({
        sourceType: 'PROJECT_PAYMENT',
        title: '',
        projectId: '',
        accountId: '',
        amount: '',
        paymentMethod: 'Bank Transfer',
        transactionReference: '',
        incomeDate: new Date().toISOString().slice(0, 10),
        status: 'PAID',
        notes: '',
      });
    } catch (err) {
      toast.error({ title: 'Failed to record income', description: err?.message || 'Check inputs and try again.' });
    }
  }

  async function handleReverseConfirm() {
    if (!reverseTarget) return;
    try {
      await reverseMutation.mutateAsync({ id: reverseTarget.id, reason: reverseReason });
      toast.success({ title: 'Income reversed', description: 'Offsetting reversal journal entry posted.' });
      setReverseTarget(null);
      setReverseReason('');
    } catch (err) {
      toast.error({ title: 'Reversal rejected', description: err?.message || 'Unable to reverse entry.' });
    }
  }

  const columns = [
    {
      key: 'incomeNumber',
      header: 'Ref',
      render: (row) => (
        <div>
          <p className="font-semibold text-navy-950">{row.incomeNumber}</p>
          <p className="text-xs text-ink-muted">{row.incomeDate}</p>
        </div>
      ),
    },
    {
      key: 'title',
      header: 'Description & Source',
      render: (row) => (
        <div>
          <p className="font-medium text-navy-950">{row.title}</p>
          <p className="text-xs text-ink-muted">
            {row.sourceType} {row.projectName ? `• ${row.projectName}` : ''} {row.invoiceNumber ? `• ${row.invoiceNumber}` : ''}
          </p>
        </div>
      ),
    },
    {
      key: 'paymentMethod',
      header: 'Method & Account',
      render: (row) => (
        <div className="text-xs">
          <p className="font-medium text-navy-950">{row.paymentMethod}</p>
          <p className="text-ink-muted">{row.accountName || 'Pending Cash'}</p>
        </div>
      ),
    },
    {
      key: 'amount',
      header: 'Amount',
      render: (row) => (
        <div>
          <p className="font-semibold text-navy-950">{formatInr(row.amount)}</p>
          {Number(row.refundedAmount) > 0 ? (
            <p className="text-xs text-rose-700">Refunded: {formatInr(row.refundedAmount)}</p>
          ) : null}
        </div>
      ),
    },
    {
      key: 'status',
      header: 'Status',
      render: (row) => <Badge variant={statusBadgeVariant(row.status)}>{row.status}</Badge>,
    },
    {
      key: 'actions',
      header: 'Actions',
      render: (row) => (
        <div className="flex flex-wrap gap-1.5">
          <Button type="button" size="sm" variant="outline" onClick={() => setAttachmentTarget(row)}>
            <Paperclip className="h-3.5 w-3.5" />
            <span>Proof</span>
          </Button>
          {row.status !== 'REFUNDED' && row.status !== 'PENDING' ? (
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
        title="Income Management"
        pageLabel="Income Management"
        subtitle="Automatic settlements from Razorpay/Stripe/Billing plus manual business income. Only PAID receipts increase available cash."
        action={
          <Button type="button" variant="primary" onClick={() => setCreateOpen(true)}>
            <Plus className="h-4 w-4" aria-hidden="true" />
            <span>Add Manual Income</span>
          </Button>
        }
      />

      <Card>
        <CardContent className="flex flex-wrap items-center gap-3 p-4">
          <div className="relative flex-1 min-w-[200px]">
            <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-ink-muted" />
            <Input
              placeholder="Search title, income #, reference..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="pl-9"
            />
          </div>
          <select value={sourceFilter} onChange={(e) => setSourceFilter(e.target.value)} className={financeSelectClass}>
            <option value="ALL">All Sources</option>
            {INCOME_SOURCES.map((s) => (
              <option key={s} value={s}>{s}</option>
            ))}
          </select>
          <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)} className={financeSelectClass}>
            <option value="ALL">All Statuses</option>
            {['PENDING', 'PARTIALLY_PAID', 'PAID', 'FAILED', 'REFUNDED', 'PARTIALLY_REFUNDED'].map((st) => (
              <option key={st} value={st}>{st}</option>
            ))}
          </select>
        </CardContent>
      </Card>

      {incomeQuery.isError ? (
        <ErrorState title="Unable to load income ledger" message={incomeQuery.error?.message} onRetry={() => incomeQuery.refetch()} />
      ) : (
        <Card>
          <CardHeader>
            <CardTitle>Income History</CardTitle>
            <CardDescription>{(incomeQuery.data || []).length} records</CardDescription>
          </CardHeader>
          <CardContent>
            <DataTable
              columns={columns}
              data={incomeQuery.data || []}
              loading={incomeQuery.isLoading}
              emptyMessage="No income records found for the current filters."
            />
          </CardContent>
        </Card>
      )}

      <Dialog open={createOpen} onOpenChange={setCreateOpen}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle>Record Manual Income</DialogTitle>
            <DialogDescription>Creates an auditable income entry and balanced ledger posting.</DialogDescription>
          </DialogHeader>
          <form onSubmit={handleCreateSubmit} className="space-y-3">
            <FormField label="Income Source" required>
              <select
                value={form.sourceType}
                onChange={(e) => setForm({ ...form, sourceType: e.target.value })}
                className={financeSelectClass + ' w-full'}
              >
                {INCOME_SOURCES.map((s) => (
                  <option key={s} value={s}>{s}</option>
                ))}
              </select>
            </FormField>
            <FormField label="Title" required>
              <Input value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} required />
            </FormField>
            <div className="grid grid-cols-2 gap-3">
              <FormField label="Amount (INR)" required>
                <Input type="number" step="0.01" min="0.01" value={form.amount} onChange={(e) => setForm({ ...form, amount: e.target.value })} required />
              </FormField>
              <FormField label="Date" required>
                <Input type="date" value={form.incomeDate} onChange={(e) => setForm({ ...form, incomeDate: e.target.value })} required />
              </FormField>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <FormField label="Deposit Account">
                <select value={form.accountId} onChange={(e) => setForm({ ...form, accountId: e.target.value })} className={financeSelectClass + ' w-full'}>
                  <option value="">Default Bank Account</option>
                  {cashAccounts.map((acc) => (
                    <option key={acc.id} value={acc.id}>{acc.name}</option>
                  ))}
                </select>
              </FormField>
              <FormField label="Status">
                <select value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value })} className={financeSelectClass + ' w-full'}>
                  <option value="PAID">PAID (Increases Cash)</option>
                  <option value="PENDING">PENDING (No Cash Impact)</option>
                </select>
              </FormField>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <FormField label="Project (optional)">
                <select value={form.projectId} onChange={(e) => setForm({ ...form, projectId: e.target.value })} className={financeSelectClass + ' w-full'}>
                  <option value="">No Specific Project</option>
                  {(projectsQuery.data || []).map((p) => (
                    <option key={p.projectId} value={p.projectId}>{p.projectCode} — {p.projectName}</option>
                  ))}
                </select>
              </FormField>
              <FormField label="Payment Method" required>
                <Input value={form.paymentMethod} onChange={(e) => setForm({ ...form, paymentMethod: e.target.value })} required />
              </FormField>
            </div>
            <FormField label="Transaction ID / Reference">
              <Input value={form.transactionReference} onChange={(e) => setForm({ ...form, transactionReference: e.target.value })} />
            </FormField>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setCreateOpen(false)}>Cancel</Button>
              <Button type="submit" variant="primary" disabled={createMutation.isPending}>
                {createMutation.isPending ? 'Saving...' : 'Save Income'}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      <Dialog open={Boolean(reverseTarget)} onOpenChange={(o) => !o && setReverseTarget(null)}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Reverse Income Entry</DialogTitle>
            <DialogDescription>
              Posted financial records are immutable. Enter a reason to post an offsetting reversal transaction for{' '}
              <strong>{reverseTarget?.incomeNumber}</strong>.
            </DialogDescription>
          </DialogHeader>
          <Input
            placeholder="Reason for reversal (e.g. Duplicate entry / client chargeback)"
            value={reverseReason}
            onChange={(e) => setReverseReason(e.target.value)}
          />
          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => setReverseTarget(null)}>Cancel</Button>
            <Button type="button" variant="danger" onClick={handleReverseConfirm} disabled={reverseReason.trim().length < 3 || reverseMutation.isPending}>
              {reverseMutation.isPending ? 'Reversing...' : 'Confirm Reversal'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <FinanceAttachmentsDialog
        open={Boolean(attachmentTarget)}
        onOpenChange={(o) => !o && setAttachmentTarget(null)}
        entityType="INCOME"
        entityId={attachmentTarget?.id}
        title={attachmentTarget?.incomeNumber}
      />
    </div>
  );
}
