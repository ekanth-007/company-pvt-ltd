import * as React from 'react';
import { Check, Loader2, Plus, Receipt, Trash2 } from 'lucide-react';
import { useToast } from '@/components/feedback/ToastProvider';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/Card';
import { Input } from '@/components/ui/Input';
import { Label } from '@/components/ui/Label';
import { useBillingExpenses, useExpenseMutations } from '@/features/company/hooks/useCompanyWorkflow';
import { formatCurrencyDisplay, formatDate } from '@/lib/utils/formatters';

const STATUS_BADGE = Object.freeze({
  RECORDED: 'neutral',
  APPROVED: 'info',
  REIMBURSED: 'success',
});

export function ExpensesTabPanel() {
  const { toast } = useToast();
  const [search, setSearch] = React.useState('');
  const [statusFilter, setStatusFilter] = React.useState('ALL');
  const [title, setTitle] = React.useState('');
  const [category, setCategory] = React.useState('INFRASTRUCTURE');
  const [amount, setAmount] = React.useState('');
  const [expenseDate, setExpenseDate] = React.useState(() => new Date().toISOString().slice(0, 10));
  const [notes, setNotes] = React.useState('');

  const expensesQuery = useBillingExpenses({
    search: search.trim() || undefined,
    status: statusFilter,
    page: 1,
    pageSize: 50,
  });
  const mutations = useExpenseMutations();

  const items = expensesQuery.data?.items || [];
  const totalAmount = expensesQuery.data?.summary?.totalAmount ?? 0;

  const handleCreate = async (e) => {
    e.preventDefault();
    try {
      await mutations.create.mutateAsync({
        title: title.trim(),
        category: category.trim(),
        amount: Number(amount),
        currency: 'INR',
        expenseDate,
        notes: notes.trim() || null,
      });
      setTitle('');
      setAmount('');
      setNotes('');
      toast({ title: 'Expense recorded', variant: 'success' });
    } catch (error) {
      toast({ title: 'Unable to record expense', description: error?.message, variant: 'error' });
    }
  };

  return (
    <div className="grid gap-6 lg:grid-cols-3">
      <Card>
        <CardHeader>
          <CardTitle className="text-base">Record Company / Project Expense</CardTitle>
          <CardDescription>Track operational and project delivery costs.</CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleCreate} className="space-y-3">
            <div className="space-y-1">
              <Label htmlFor="exp-title">Expense Title</Label>
              <Input
                id="exp-title"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                required
                placeholder="Cloud Hosting & Staging Servers"
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1">
                <Label htmlFor="exp-category">Category</Label>
                <Input
                  id="exp-category"
                  value={category}
                  onChange={(e) => setCategory(e.target.value)}
                  required
                />
              </div>
              <div className="space-y-1">
                <Label htmlFor="exp-amount">Amount (INR)</Label>
                <Input
                  id="exp-amount"
                  type="number"
                  min="1"
                  step="0.01"
                  value={amount}
                  onChange={(e) => setAmount(e.target.value)}
                  required
                />
              </div>
            </div>
            <div className="space-y-1">
              <Label htmlFor="exp-date">Expense Date</Label>
              <Input
                id="exp-date"
                type="date"
                value={expenseDate}
                onChange={(e) => setExpenseDate(e.target.value)}
                required
              />
            </div>
            <div className="space-y-1">
              <Label htmlFor="exp-notes">Notes</Label>
              <Input
                id="exp-notes"
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Optional vendor or receipt ref"
              />
            </div>
            <Button type="submit" disabled={mutations.create.isPending} className="w-full">
              {mutations.create.isPending ? (
                <Loader2 className="mr-1.5 h-4 w-4 animate-spin" />
              ) : (
                <Plus className="mr-1.5 h-4 w-4" />
              )}
              Record Expense
            </Button>
          </form>
        </CardContent>
      </Card>

      <Card className="lg:col-span-2">
        <CardHeader className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <CardTitle className="flex items-center gap-2 text-base">
              <Receipt className="h-4 w-4 text-brand-blue" />
              <span>Expense Ledger</span>
            </CardTitle>
            <CardDescription>
              Filtered total: <strong>{formatCurrencyDisplay(totalAmount, 'INR')}</strong>
            </CardDescription>
          </div>
          <div className="flex flex-wrap gap-2">
            <Input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search expenses..."
              className="w-44"
              aria-label="Search expenses"
            />
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="h-10 rounded-md border border-surface-border bg-surface-white px-3 text-sm"
              aria-label="Filter expense status"
            >
              <option value="ALL">All Statuses</option>
              <option value="RECORDED">Recorded</option>
              <option value="APPROVED">Approved</option>
              <option value="REIMBURSED">Reimbursed</option>
            </select>
          </div>
        </CardHeader>
        <CardContent className="space-y-3">
          {items.length === 0 ? (
            <p className="py-6 text-center text-sm text-ink-muted">No expenses match current filters.</p>
          ) : (
            items.map((exp) => (
              <div key={exp.id} className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-surface-border p-3 text-sm">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="font-mono text-xs text-ink-muted">{exp.expenseCode}</span>
                    <span className="font-medium text-ink-primary">{exp.title}</span>
                    <Badge variant={STATUS_BADGE[exp.status] || 'neutral'}>{exp.status}</Badge>
                  </div>
                  <p className="mt-1 text-xs text-ink-secondary">
                    {exp.category} &bull; {formatDate(exp.expenseDate)}
                    {exp.projectName ? ` • Project: ${exp.projectName}` : ''}
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <span className="font-semibold text-navy-950">
                    {formatCurrencyDisplay(exp.amount, exp.currency)}
                  </span>
                  {exp.status === 'RECORDED' && (
                    <Button
                      size="sm"
                      variant="outline"
                      disabled={mutations.updateStatus.isPending}
                      onClick={() =>
                        mutations.updateStatus.mutate(
                          { id: exp.id, payload: { status: 'APPROVED' } },
                          {
                            onError: (err) =>
                              toast({
                                title: 'Unable to approve expense',
                                description: err?.message || 'Check permissions and try again.',
                                variant: 'error',
                              }),
                          }
                        )
                      }
                    >
                      <Check className="mr-1 h-3.5 w-3.5" />
                      Approve
                    </Button>
                  )}
                  <Button
                    size="sm"
                    variant="outline"
                    disabled={mutations.remove.isPending}
                    onClick={() =>
                      mutations.remove.mutate(exp.id, {
                        onError: (err) =>
                          toast({
                            title: 'Unable to delete expense',
                            description: err?.message || 'Approved expenses cannot be deleted.',
                            variant: 'error',
                          }),
                      })
                    }
                    aria-label={`Delete expense ${exp.expenseCode}`}
                  >
                    <Trash2 className="h-3.5 w-3.5 text-status-danger" />
                  </Button>
                </div>
              </div>
            ))
          )}
        </CardContent>
      </Card>
    </div>
  );
}
