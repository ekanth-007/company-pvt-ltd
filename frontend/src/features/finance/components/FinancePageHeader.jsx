import { Breadcrumbs } from '@/components/navigation/Breadcrumbs';
import { Badge } from '@/components/ui/Badge';

export function FinancePageHeader({ title, subtitle, pageLabel, badgeText = 'INR (₹) Ledger', action }) {
  return (
    <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
      <div className="space-y-1">
        <Breadcrumbs
          items={[
            { label: 'Admin', to: '/admin' },
            { label: 'Finance & Accounts', to: '/admin/finance' },
            ...(pageLabel ? [{ label: pageLabel }] : []),
          ]}
        />
        <div className="flex flex-wrap items-center gap-2">
          <h1 className="font-display text-2xl font-bold tracking-tight text-navy-950">{title}</h1>
          {badgeText ? <Badge variant="info">{badgeText}</Badge> : null}
        </div>
        {subtitle ? <p className="max-w-3xl text-sm text-ink-muted">{subtitle}</p> : null}
      </div>
      {action ? <div className="flex flex-wrap items-center gap-2">{action}</div> : null}
    </div>
  );
}
