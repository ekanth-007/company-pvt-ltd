import * as React from 'react';
import { CreditCard, Plus, Settings2 } from 'lucide-react';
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
import { FinancePageHeader } from '@/features/finance/components/FinancePageHeader';
import { financeSelectClass } from '@/features/finance/components/FinancePeriodToolbar';
import {
  useFinanceAccounts,
  useFinanceMutation,
  useFinancePayroll,
  useFinanceProjectProfitability,
} from '@/features/finance/hooks/useFinanceQueries';
import { financeService } from '@/features/finance/services/financeService';
import { formatInr, statusBadgeVariant } from '@/features/finance/utils/financeFormat';
import { useDocumentTitle } from '@/hooks/useDocumentTitle';

export function FinancePayrollPage() {
  useDocumentTitle('Employee Salaries & Payroll • Finance & Accounts');
  const toast = useToast();
  const [payMonth, setPayMonth] = React.useState(new Date().toISOString().slice(0, 7));
  const [compTarget, setCompTarget] = React.useState(null);
  const [compForm, setCompForm] = React.useState({
    baseSalary: '',
    defaultAllowances: '0',
    defaultDeductions: '0',
    effectiveFrom: new Date().toISOString().slice(0, 10),
    bankAccountMasked: '',
  });
  const [genOpen, setGenOpen] = React.useState(false);
  const [genForm, setGenForm] = React.useState({
    employeeId: '',
    bonus: '0',
    allowances: '',
    deductions: '',
    projectId: '',
    notes: '',
  });
  const [payTarget, setPayTarget] = React.useState(null);
  const [payForm, setPayForm] = React.useState({
    paymentAccountId: '',
    paymentMethod: 'Bank Transfer (NEFT)',
    transactionReference: '',
  });

  const payrollQuery = useFinancePayroll(payMonth);
  const accountsQuery = useFinanceAccounts();
  const projectsQuery = useFinanceProjectProfitability();

  const compMutation = useFinanceMutation(({ employeeId, payload }) =>
    financeService.upsertCompensation(employeeId, payload)
  );
  const genMutation = useFinanceMutation((payload) => financeService.generatePayroll(payload));
  const payMutation = useFinanceMutation(({ id, payload }) => financeService.payPayroll(id, payload));

  const data = payrollQuery.data;
  const compensations = data?.compensations || [];
  const records = data?.records || [];
  const cashAccounts = (accountsQuery.data || []).filter((a) => a.cashAccount);

  function openCompensation(row) {
    setCompTarget(row);
    setCompForm({
      baseSalary: String(row.baseSalary ?? 0),
      defaultAllowances: String(row.defaultAllowances ?? 0),
      defaultDeductions: String(row.defaultDeductions ?? 0),
      effectiveFrom: row.effectiveFrom || new Date().toISOString().slice(0, 10),
      bankAccountMasked: row.bankAccountMasked || '',
    });
  }

  async function saveCompensation(e) {
    e.preventDefault();
    if (!compTarget) return;
    try {
      await compMutation.mutateAsync({
        employeeId: compTarget.employeeId,
        payload: {
          baseSalary: Number(compForm.baseSalary),
          defaultAllowances: Number(compForm.defaultAllowances || 0),
          defaultDeductions: Number(compForm.defaultDeductions || 0),
          effectiveFrom: compForm.effectiveFrom,
          bankAccountMasked: compForm.bankAccountMasked || null,
        },
      });
      toast.success({ title: 'Salary profile updated' });
      setCompTarget(null);
    } catch (err) {
      toast.error({ title: 'Failed to update compensation', description: err?.message });
    }
  }

  async function handleGenerate(e) {
    e.preventDefault();
    try {
      await genMutation.mutateAsync({
        payMonth,
        employeeId: Number(genForm.employeeId),
        bonus: genForm.bonus !== '' ? Number(genForm.bonus) : null,
        allowances: genForm.allowances !== '' ? Number(genForm.allowances) : null,
        deductions: genForm.deductions !== '' ? Number(genForm.deductions) : null,
        projectId: genForm.projectId ? Number(genForm.projectId) : null,
        notes: genForm.notes || null,
      });
      toast.success({ title: 'Payroll generated', description: `Accrued monthly payroll for ${payMonth}.` });
      setGenOpen(false);
    } catch (err) {
      toast.error({ title: 'Payroll generation failed', description: err?.message });
    }
  }

  async function handlePayPayroll(e) {
    e.preventDefault();
    if (!payTarget) return;
    try {
      await payMutation.mutateAsync({
        id: payTarget.id,
        payload: {
          paymentAccountId: payForm.paymentAccountId ? Number(payForm.paymentAccountId) : null,
          paymentMethod: payForm.paymentMethod,
          transactionReference: payForm.transactionReference || null,
        },
      });
      toast.success({ title: 'Salary paid', description: 'Bank balance and payroll ledger updated.' });
      setPayTarget(null);
    } catch (err) {
      toast.error({ title: 'Disbursement failed', description: err?.message });
    }
  }

  const payrollCols = [
    {
      key: 'payrollCode',
      header: 'Payroll #',
      render: (r) => (
        <div>
          <p className="font-semibold text-navy-950">{r.payrollCode}</p>
          <p className="text-xs text-ink-muted">{r.payMonth}</p>
        </div>
      ),
    },
    {
      key: 'employeeName',
      header: 'Employee',
      render: (r) => (
        <div>
          <p className="font-medium text-navy-950">{r.employeeName}</p>
          <p className="text-xs text-ink-muted">{r.employeeEmail}</p>
        </div>
      ),
    },
    {
      key: 'netPay',
      header: 'Breakdown & Net Pay',
      render: (r) => (
        <div>
          <p className="font-semibold text-navy-950">{formatInr(r.netPay)}</p>
          <p className="text-xs text-ink-muted">
            Base {formatInr(r.baseSalary)} + Allow {formatInr(r.allowances)} + Bonus {formatInr(r.bonus)} − Ded {formatInr(r.deductions)}
          </p>
        </div>
      ),
    },
    {
      key: 'paymentStatus',
      header: 'Status',
      render: (r) => <Badge variant={statusBadgeVariant(r.paymentStatus)}>{r.paymentStatus}</Badge>,
    },
    {
      key: 'actions',
      header: 'Actions',
      render: (r) =>
        r.paymentStatus !== 'PAID' ? (
          <Button type="button" size="sm" variant="primary" onClick={() => setPayTarget(r)}>
            <CreditCard className="h-3.5 w-3.5" />
            <span>Disburse</span>
          </Button>
        ) : (
          <span className="text-xs text-ink-muted">{r.paymentDate || 'Paid'}</span>
        ),
    },
  ];

  const compCols = [
    { key: 'employeeName', header: 'Employee', render: (c) => <div><p className="font-semibold text-navy-950">{c.employeeName}</p><p className="text-xs text-ink-muted">{c.designation || c.department || c.employeeEmail}</p></div> },
    { key: 'baseSalary', header: 'Base Salary', render: (c) => formatInr(c.baseSalary) },
    { key: 'defaultAllowances', header: 'Allowances', render: (c) => formatInr(c.defaultAllowances) },
    { key: 'defaultDeductions', header: 'Deductions', render: (c) => formatInr(c.defaultDeductions) },
    {
      key: 'actions',
      header: 'Configure',
      render: (c) => (
        <Button type="button" size="sm" variant="outline" onClick={() => openCompensation(c)}>
          <Settings2 className="h-3.5 w-3.5" />
          <span>Edit Package</span>
        </Button>
      ),
    },
  ];

  return (
    <div className="space-y-6">
      <FinancePageHeader
        title="Employee Salaries & Payroll"
        pageLabel="Payroll"
        subtitle="Restricted Admin compensation profiles, monthly payroll runs, bonuses, allowances, deductions, and bank disbursement."
        action={
          <div className="flex items-center gap-2">
            <Input type="month" value={payMonth} onChange={(e) => setPayMonth(e.target.value)} className="w-44" />
            <Button type="button" variant="primary" onClick={() => setGenOpen(true)}>
              <Plus className="h-4 w-4" />
              <span>Generate Payroll</span>
            </Button>
          </div>
        }
      />

      {payrollQuery.isError ? (
        <ErrorState title="Unable to load payroll" message={payrollQuery.error?.message} onRetry={() => payrollQuery.refetch()} />
      ) : null}

      {data ? (
        <div className="grid gap-4 sm:grid-cols-2">
          <Card><CardContent className="p-4"><p className="text-xs text-ink-muted">Total Paid ({payMonth})</p><p className="mt-1 text-xl font-bold text-emerald-700">{formatInr(data.totalPaidSalaries ?? data.totalPaid)}</p></CardContent></Card>
          <Card><CardContent className="p-4"><p className="text-xs text-ink-muted">Pending Salaries ({payMonth})</p><p className="mt-1 text-xl font-bold text-amber-700">{formatInr(data.totalPendingSalaries ?? data.totalPending)}</p></CardContent></Card>
        </div>
      ) : null}

      <Card>
        <CardHeader>
          <CardTitle>Monthly Payroll Runs ({payMonth})</CardTitle>
          <CardDescription>{records.length} employee payroll entries</CardDescription>
        </CardHeader>
        <CardContent>
          <DataTable columns={payrollCols} data={records} loading={payrollQuery.isLoading} />
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Employee Compensation Directory</CardTitle>
          <CardDescription>Base monthly packages protected behind finance RBAC</CardDescription>
        </CardHeader>
        <CardContent>
          <DataTable columns={compCols} data={compensations} loading={payrollQuery.isLoading} />
        </CardContent>
      </Card>

      <Dialog open={Boolean(compTarget)} onOpenChange={(o) => !o && setCompTarget(null)}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Edit Salary Package — {compTarget?.employeeName}</DialogTitle>
          </DialogHeader>
          <form onSubmit={saveCompensation} className="space-y-3">
            <FormField label="Base Salary (INR)" required>
              <Input type="number" step="0.01" min="0" value={compForm.baseSalary} onChange={(e) => setCompForm({ ...compForm, baseSalary: e.target.value })} required />
            </FormField>
            <div className="grid grid-cols-2 gap-3">
              <FormField label="Allowances">
                <Input type="number" step="0.01" min="0" value={compForm.defaultAllowances} onChange={(e) => setCompForm({ ...compForm, defaultAllowances: e.target.value })} />
              </FormField>
              <FormField label="Deductions">
                <Input type="number" step="0.01" min="0" value={compForm.defaultDeductions} onChange={(e) => setCompForm({ ...compForm, defaultDeductions: e.target.value })} />
              </FormField>
            </div>
            <FormField label="Effective Date" required>
              <Input type="date" value={compForm.effectiveFrom} onChange={(e) => setCompForm({ ...compForm, effectiveFrom: e.target.value })} required />
            </FormField>
            <FormField label="Masked Account Reference (last 4 only)">
              <Input placeholder="HDFC-XXXX1234" value={compForm.bankAccountMasked} onChange={(e) => setCompForm({ ...compForm, bankAccountMasked: e.target.value })} />
            </FormField>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setCompTarget(null)}>Cancel</Button>
              <Button type="submit" variant="primary" disabled={compMutation.isPending}>Save Package</Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      <Dialog open={genOpen} onOpenChange={setGenOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Generate Payroll Entry ({payMonth})</DialogTitle>
            <DialogDescription>Accrues salary payable without double-counting.</DialogDescription>
          </DialogHeader>
          <form onSubmit={handleGenerate} className="space-y-3">
            <FormField label="Employee" required>
              <select value={genForm.employeeId} onChange={(e) => setGenForm({ ...genForm, employeeId: e.target.value })} className={financeSelectClass + ' w-full'} required>
                <option value="">Select Employee...</option>
                {compensations.map((c) => (
                  <option key={c.employeeId} value={c.employeeId}>
                    {c.employeeName} (Base {formatInr(c.baseSalary)})
                  </option>
                ))}
              </select>
            </FormField>
            <div className="grid grid-cols-3 gap-2">
              <FormField label="Bonus">
                <Input type="number" step="0.01" min="0" value={genForm.bonus} onChange={(e) => setGenForm({ ...genForm, bonus: e.target.value })} />
              </FormField>
              <FormField label="Allowances (override)">
                <Input type="number" step="0.01" min="0" value={genForm.allowances} onChange={(e) => setGenForm({ ...genForm, allowances: e.target.value })} />
              </FormField>
              <FormField label="Deductions (override)">
                <Input type="number" step="0.01" min="0" value={genForm.deductions} onChange={(e) => setGenForm({ ...genForm, deductions: e.target.value })} />
              </FormField>
            </div>
            <FormField label="Allocate to Project (optional)">
              <select value={genForm.projectId} onChange={(e) => setGenForm({ ...genForm, projectId: e.target.value })} className={financeSelectClass + ' w-full'}>
                <option value="">General Company Payroll</option>
                {(projectsQuery.data || []).map((p) => (
                  <option key={p.projectId} value={p.projectId}>{p.projectCode} — {p.projectName}</option>
                ))}
              </select>
            </FormField>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setGenOpen(false)}>Cancel</Button>
              <Button type="submit" variant="primary" disabled={genMutation.isPending}>Generate</Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      <Dialog open={Boolean(payTarget)} onOpenChange={(o) => !o && setPayTarget(null)}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Disburse Salary — {payTarget?.employeeName}</DialogTitle>
            <DialogDescription>Net Payable: <strong>{formatInr(payTarget?.netPay)}</strong></DialogDescription>
          </DialogHeader>
          <form onSubmit={handlePayPayroll} className="space-y-3">
            <FormField label="Pay From Account">
              <select value={payForm.paymentAccountId} onChange={(e) => setPayForm({ ...payForm, paymentAccountId: e.target.value })} className={financeSelectClass + ' w-full'}>
                <option value="">Default Bank Account</option>
                {cashAccounts.map((acc) => (
                  <option key={acc.id} value={acc.id}>{acc.name} ({formatInr(acc.currentBalance)})</option>
                ))}
              </select>
            </FormField>
            <FormField label="Method" required>
              <Input value={payForm.paymentMethod} onChange={(e) => setPayForm({ ...payForm, paymentMethod: e.target.value })} required />
            </FormField>
            <FormField label="Transaction Ref">
              <Input value={payForm.transactionReference} onChange={(e) => setPayForm({ ...payForm, transactionReference: e.target.value })} />
            </FormField>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setPayTarget(null)}>Cancel</Button>
              <Button type="submit" variant="primary" disabled={payMutation.isPending}>Disburse Salary</Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
