import * as React from 'react';
import { ArrowRightLeft, CheckSquare, Plus } from 'lucide-react';
import { ErrorState } from '@/components/feedback/ErrorState';
import { useToast } from '@/components/feedback/ToastProvider';
import { FormField } from '@/components/forms/FormField';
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
import { FinancePageHeader } from '@/features/finance/components/FinancePageHeader';
import { financeSelectClass } from '@/features/finance/components/FinancePeriodToolbar';
import { useFinanceAccounts, useFinanceMutation } from '@/features/finance/hooks/useFinanceQueries';
import { financeService } from '@/features/finance/services/financeService';
import { formatInr, statusBadgeVariant } from '@/features/finance/utils/financeFormat';
import { useDocumentTitle } from '@/hooks/useDocumentTitle';

export function FinanceAccountsPage() {
  useDocumentTitle('Bank & Cash Accounts • Finance & Accounts');
  const toast = useToast();
  const [createOpen, setCreateOpen] = React.useState(false);
  const [transferOpen, setTransferOpen] = React.useState(false);
  const [reconcileTarget, setReconcileTarget] = React.useState(null);
  const [selectedAccountId, setSelectedAccountId] = React.useState(null);
  const [accountTxns, setAccountTxns] = React.useState([]);

  const [newAcc, setNewAcc] = React.useState({
    accountCode: '',
    name: '',
    accountSubtype: 'BANK',
    institutionName: '',
    accountLast4: '',
    openingBalance: '0',
    notes: '',
  });

  const [transfer, setTransfer] = React.useState({
    fromAccountId: '',
    toAccountId: '',
    amount: '',
    transferDate: new Date().toISOString().slice(0, 10),
    description: '',
  });

  const [recForm, setRecForm] = React.useState({
    statementDate: new Date().toISOString().slice(0, 10),
    statementBalance: '',
    notes: '',
  });

  const accountsQuery = useFinanceAccounts();
  const createMutation = useFinanceMutation((payload) => financeService.createAccount(payload));
  const transferMutation = useFinanceMutation((payload) => financeService.transferBetweenAccounts(payload));
  const reconcileMutation = useFinanceMutation(({ id, payload }) => financeService.reconcileAccount(id, payload));

  const accounts = accountsQuery.data || [];
  const cashAccounts = accounts.filter((a) => a.cashAccount);
  const totalCash = cashAccounts.reduce((acc, a) => acc + Number(a.currentBalance || 0), 0);

  async function loadTransactions(accountId) {
    setSelectedAccountId(accountId);
    try {
      const list = await financeService.listAccountTransactions(accountId);
      setAccountTxns(list || []);
    } catch {
      setAccountTxns([]);
    }
  }

  async function handleCreateAccount(e) {
    e.preventDefault();
    try {
      await createMutation.mutateAsync({ ...newAcc, openingBalance: Number(newAcc.openingBalance || 0) });
      toast.success({ title: 'Account created' });
      setCreateOpen(false);
    } catch (err) {
      toast.error({ title: 'Failed to create account', description: err?.message });
    }
  }

  async function handleTransfer(e) {
    e.preventDefault();
    try {
      await transferMutation.mutateAsync({
        ...transfer,
        fromAccountId: Number(transfer.fromAccountId),
        toAccountId: Number(transfer.toAccountId),
        amount: Number(transfer.amount),
      });
      toast.success({ title: 'Transfer posted', description: 'Total available cash remains conserved across accounts.' });
      setTransferOpen(false);
    } catch (err) {
      toast.error({ title: 'Transfer failed', description: err?.message });
    }
  }

  async function handleReconcile(e) {
    e.preventDefault();
    if (!reconcileTarget) return;
    try {
      const res = await reconcileMutation.mutateAsync({
        id: reconcileTarget.id,
        payload: { ...recForm, statementBalance: Number(recForm.statementBalance) },
      });
      toast.success({
        title: `Reconciliation: ${res.status}`,
        description: `Variance: ${formatInr(res.varianceAmount)}`,
      });
      setReconcileTarget(null);
    } catch (err) {
      toast.error({ title: 'Reconciliation failed', description: err?.message });
    }
  }

  return (
    <div className="space-y-6">
      <FinancePageHeader
        title="Bank & Cash Accounts"
        pageLabel="Bank & Cash"
        subtitle="Manage operating bank accounts, petty cash, payment gateway clearing balances, internal transfers, and statement reconciliation."
        action={
          <>
            <Button type="button" variant="outline" onClick={() => setTransferOpen(true)}>
              <ArrowRightLeft className="h-4 w-4" />
              <span>Transfer Funds</span>
            </Button>
            <Button type="button" variant="primary" onClick={() => setCreateOpen(true)}>
              <Plus className="h-4 w-4" />
              <span>Add Account</span>
            </Button>
          </>
        }
      />

      <Card>
        <CardContent className="flex items-center justify-between p-4">
          <div>
            <p className="text-xs uppercase text-ink-muted">Total Actual Available Cash (Bank + Cash + Clearing)</p>
            <p className="text-2xl font-bold text-emerald-700">{formatInr(totalCash)}</p>
          </div>
          <Badge variant="success">{cashAccounts.length} Liquid Accounts</Badge>
        </CardContent>
      </Card>

      {accountsQuery.isError ? (
        <ErrorState title="Unable to load accounts" message={accountsQuery.error?.message} onRetry={() => accountsQuery.refetch()} />
      ) : (
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {accounts.map((acc) => (
            <Card key={acc.id}>
              <CardHeader className="pb-2">
                <div className="flex items-center justify-between">
                  <Badge variant={acc.cashAccount ? 'success' : 'neutral'}>{acc.accountSubtype}</Badge>
                  <span className="text-xs font-mono text-ink-muted">#{acc.accountCode}</span>
                </div>
                <CardTitle className="mt-2 text-base">{acc.name}</CardTitle>
                <CardDescription>
                  {acc.institutionName || acc.accountClass} {acc.accountLast4 ? `•••• ${acc.accountLast4}` : ''}
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-3">
                <div className="flex items-baseline justify-between">
                  <span className="text-xs text-ink-muted">Current Balance</span>
                  <span className="text-lg font-bold text-navy-950">{formatInr(acc.currentBalance)}</span>
                </div>
                <div className="flex items-baseline justify-between text-xs text-ink-muted">
                  <span>Opening Balance</span>
                  <span>{formatInr(acc.openingBalance)}</span>
                </div>
                <div className="flex flex-wrap gap-2 pt-2">
                  <Button type="button" size="sm" variant="outline" onClick={() => loadTransactions(acc.id)}>
                    Transactions
                  </Button>
                  {acc.cashAccount ? (
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      onClick={() => {
                        setReconcileTarget(acc);
                        setRecForm({
                          statementDate: new Date().toISOString().slice(0, 10),
                          statementBalance: String(acc.currentBalance),
                          notes: '',
                        });
                      }}
                    >
                      <CheckSquare className="h-3.5 w-3.5" />
                      <span>Reconcile</span>
                    </Button>
                  ) : null}
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      {selectedAccountId ? (
        <Card>
          <CardHeader>
            <CardTitle>Account Transaction History</CardTitle>
            <CardDescription>{accountTxns.length} posted transactions</CardDescription>
          </CardHeader>
          <CardContent>
            {accountTxns.length === 0 ? (
              <p className="text-sm text-ink-muted">No ledger transactions posted against this account yet.</p>
            ) : (
              <div className="space-y-2">
                {accountTxns.map((t) => (
                  <div key={t.id} className="flex items-center justify-between rounded-lg border border-surface-border px-3 py-2 text-sm">
                    <div>
                      <p className="font-semibold text-navy-950">{t.transactionNumber} — {t.description}</p>
                      <p className="text-xs text-ink-muted">{t.transactionDate} • {t.transactionType} • {t.paymentMethod || 'Ledger'}</p>
                    </div>
                    <div className="text-right">
                      <p className="font-semibold text-navy-950">{formatInr(t.amount)}</p>
                      <Badge variant={statusBadgeVariant(t.status)}>{t.status}</Badge>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      ) : null}

      <Dialog open={createOpen} onOpenChange={setCreateOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader><DialogTitle>Create Financial Account</DialogTitle><DialogDescription>Never store PINs, online passwords, or API secrets.</DialogDescription></DialogHeader>
          <form onSubmit={handleCreateAccount} className="space-y-3">
            <div className="grid grid-cols-2 gap-3">
              <FormField label="Account Code" required><Input placeholder="1050" value={newAcc.accountCode} onChange={(e) => setNewAcc({ ...newAcc, accountCode: e.target.value })} required /></FormField>
              <FormField label="Subtype" required>
                <select value={newAcc.accountSubtype} onChange={(e) => setNewAcc({ ...newAcc, accountSubtype: e.target.value })} className={financeSelectClass + ' w-full'}>
                  <option value="BANK">BANK</option>
                  <option value="CASH">CASH</option>
                  <option value="PAYMENT_GATEWAY_CLEARING">GATEWAY CLEARING</option>
                  <option value="OTHER">OTHER</option>
                </select>
              </FormField>
            </div>
            <FormField label="Account Name" required><Input value={newAcc.name} onChange={(e) => setNewAcc({ ...newAcc, name: e.target.value })} required /></FormField>
            <div className="grid grid-cols-2 gap-3">
              <FormField label="Institution Name"><Input value={newAcc.institutionName} onChange={(e) => setNewAcc({ ...newAcc, institutionName: e.target.value })} /></FormField>
              <FormField label="Last 4 Digits"><Input maxLength={4} value={newAcc.accountLast4} onChange={(e) => setNewAcc({ ...newAcc, accountLast4: e.target.value })} /></FormField>
            </div>
            <FormField label="Opening Balance (INR)" required><Input type="number" step="0.01" min="0" value={newAcc.openingBalance} onChange={(e) => setNewAcc({ ...newAcc, openingBalance: e.target.value })} required /></FormField>
            <DialogFooter><Button type="button" variant="outline" onClick={() => setCreateOpen(false)}>Cancel</Button><Button type="submit" variant="primary" disabled={createMutation.isPending}>{createMutation.isPending ? 'Creating…' : 'Create'}</Button></DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      <Dialog open={transferOpen} onOpenChange={setTransferOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader><DialogTitle>Inter-Account Transfer</DialogTitle></DialogHeader>
          <form onSubmit={handleTransfer} className="space-y-3">
            <FormField label="From Account" required>
              <select value={transfer.fromAccountId} onChange={(e) => setTransfer({ ...transfer, fromAccountId: e.target.value })} className={financeSelectClass + ' w-full'} required>
                <option value="">Select source...</option>
                {cashAccounts.map((a) => <option key={a.id} value={a.id}>{a.name} ({formatInr(a.currentBalance)})</option>)}
              </select>
            </FormField>
            <FormField label="To Account" required>
              <select value={transfer.toAccountId} onChange={(e) => setTransfer({ ...transfer, toAccountId: e.target.value })} className={financeSelectClass + ' w-full'} required>
                <option value="">Select destination...</option>
                {cashAccounts.map((a) => <option key={a.id} value={a.id}>{a.name} ({formatInr(a.currentBalance)})</option>)}
              </select>
            </FormField>
            <div className="grid grid-cols-2 gap-3">
              <FormField label="Amount (INR)" required><Input type="number" step="0.01" min="0.01" value={transfer.amount} onChange={(e) => setTransfer({ ...transfer, amount: e.target.value })} required /></FormField>
              <FormField label="Date"><Input type="date" value={transfer.transferDate} onChange={(e) => setTransfer({ ...transfer, transferDate: e.target.value })} /></FormField>
            </div>
            <FormField label="Description"><Input value={transfer.description} onChange={(e) => setTransfer({ ...transfer, description: e.target.value })} /></FormField>
            <DialogFooter><Button type="button" variant="outline" onClick={() => setTransferOpen(false)}>Cancel</Button><Button type="submit" variant="primary" disabled={transferMutation.isPending}>{transferMutation.isPending ? 'Transferring…' : 'Execute Transfer'}</Button></DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      <Dialog open={Boolean(reconcileTarget)} onOpenChange={(o) => !o && setReconcileTarget(null)}>
        <DialogContent className="max-w-md">
          <DialogHeader><DialogTitle>Reconcile — {reconcileTarget?.name}</DialogTitle><DialogDescription>Book balance: {formatInr(reconcileTarget?.currentBalance)}</DialogDescription></DialogHeader>
          <form onSubmit={handleReconcile} className="space-y-3">
            <FormField label="Statement Date" required><Input type="date" value={recForm.statementDate} onChange={(e) => setRecForm({ ...recForm, statementDate: e.target.value })} required /></FormField>
            <FormField label="Bank Statement Balance (INR)" required><Input type="number" step="0.01" value={recForm.statementBalance} onChange={(e) => setRecForm({ ...recForm, statementBalance: e.target.value })} required /></FormField>
            <FormField label="Notes"><Input value={recForm.notes} onChange={(e) => setRecForm({ ...recForm, notes: e.target.value })} /></FormField>
            <DialogFooter><Button type="button" variant="outline" onClick={() => setReconcileTarget(null)}>Cancel</Button><Button type="submit" variant="primary" disabled={reconcileMutation.isPending}>{reconcileMutation.isPending ? 'Saving…' : 'Save Reconciliation'}</Button></DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
