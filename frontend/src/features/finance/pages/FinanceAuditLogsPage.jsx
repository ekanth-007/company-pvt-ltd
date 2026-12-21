import * as React from 'react';
import { BookOpen, ShieldCheck } from 'lucide-react';
import { ErrorState } from '@/components/feedback/ErrorState';
import { Badge } from '@/components/ui/Badge';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/Card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/Tabs';
import { FinancePageHeader } from '@/features/finance/components/FinancePageHeader';
import { useFinanceAuditLogs, useFinanceLedger } from '@/features/finance/hooks/useFinanceQueries';
import { formatInr, statusBadgeVariant } from '@/features/finance/utils/financeFormat';
import { useDocumentTitle } from '@/hooks/useDocumentTitle';
import { formatDateTime } from '@/lib/utils/formatters';

export function FinanceAuditLogsPage() {
  useDocumentTitle('Financial Audit Logs & Ledger • Finance & Accounts');
  const [tab, setTab] = React.useState('ledger');
  const ledgerQuery = useFinanceLedger({});
  const auditQuery = useFinanceAuditLogs();

  return (
    <div className="space-y-6">
      <FinancePageHeader
        title="Financial Audit Logs & Central Ledger"
        pageLabel="Audit Logs & Ledger"
        badgeText="Double-Entry Immutable"
        subtitle="Inspect every balanced debit/credit journal posting (DR == CR) alongside privileged financial audit trails."
      />

      <Tabs value={tab} onValueChange={setTab}>
        <TabsList>
          <TabsTrigger value="ledger" className="gap-1.5">
            <BookOpen className="h-4 w-4" />
            <span>Central Double-Entry Ledger ({(ledgerQuery.data || []).length})</span>
          </TabsTrigger>
          <TabsTrigger value="audit" className="gap-1.5">
            <ShieldCheck className="h-4 w-4" />
            <span>Financial Audit Trail ({(auditQuery.data || []).length})</span>
          </TabsTrigger>
        </TabsList>

        <TabsContent value="ledger" className="mt-4">
          {ledgerQuery.isError ? (
            <ErrorState title="Unable to load central ledger" message={ledgerQuery.error?.message} onRetry={() => ledgerQuery.refetch()} />
          ) : (
            <Card>
              <CardHeader>
                <CardTitle>Posted Journal Transactions</CardTitle>
                <CardDescription>Immutable posted ledger transactions with balanced debit/credit lines</CardDescription>
              </CardHeader>
              <CardContent className="space-y-3">
                {(ledgerQuery.data || []).length === 0 ? (
                  <p className="text-sm text-ink-muted">No financial ledger transactions recorded yet.</p>
                ) : (
                  ledgerQuery.data.map((txn) => (
                    <div key={txn.id} className="rounded-lg border border-surface-border p-3 space-y-2">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div>
                          <p className="font-semibold text-navy-950">
                            {txn.transactionNumber} • {txn.description}
                          </p>
                          <p className="text-xs text-ink-muted">
                            {txn.transactionDate} • {txn.transactionType} • {txn.sourceModule} #{txn.sourceRecordId ?? '-'}
                          </p>
                        </div>
                        <div className="flex items-center gap-2">
                          <span className="font-bold text-navy-950">{formatInr(txn.amount)}</span>
                          <Badge variant={statusBadgeVariant(txn.status)}>{txn.status}</Badge>
                        </div>
                      </div>
                      <div className="grid gap-1 rounded bg-surface-canvas p-2 text-xs">
                        {(txn.entries || []).map((entry) => (
                          <div key={entry.id} className="flex items-center justify-between">
                            <span className="text-ink-primary">
                              <strong className={entry.entryType === 'DEBIT' ? 'text-brand-blue' : 'text-emerald-700'}>
                                {entry.entryType}
                              </strong>{' '}
                              [{entry.accountCode}] {entry.accountName}
                              {entry.projectName ? ` (${entry.projectName})` : ''}
                            </span>
                            <span className="font-mono font-semibold text-navy-950">{formatInr(entry.amount)}</span>
                          </div>
                        ))}
                      </div>
                    </div>
                  ))
                )}
              </CardContent>
            </Card>
          )}
        </TabsContent>

        <TabsContent value="audit" className="mt-4">
          {auditQuery.isError ? (
            <ErrorState title="Unable to load audit trail" message={auditQuery.error?.message} onRetry={() => auditQuery.refetch()} />
          ) : (
            <Card>
              <CardHeader>
                <CardTitle>Financial Audit Logs</CardTitle>
                <CardDescription>Immutable action history across income, expenses, payroll, transfers & reconciliations</CardDescription>
              </CardHeader>
              <CardContent className="space-y-2">
                {(auditQuery.data || []).length === 0 ? (
                  <p className="text-sm text-ink-muted">No financial audit events logged yet.</p>
                ) : (
                  auditQuery.data.map((log) => (
                    <div key={log.id} className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-surface-border px-3 py-2 text-xs">
                      <div>
                        <p className="font-semibold text-navy-950">
                          {log.action} • {log.entityType} #{log.entityId}
                        </p>
                        <p className="text-ink-muted">
                          Actor: {log.actorName || 'system'} • IP: {log.ipAddress || 'internal'}
                        </p>
                      </div>
                      <span className="text-ink-muted">{formatDateTime(log.createdAt)}</span>
                    </div>
                  ))
                )}
              </CardContent>
            </Card>
          )}
        </TabsContent>
      </Tabs>
    </div>
  );
}
