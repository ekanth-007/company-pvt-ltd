import { NavLink } from 'react-router-dom';
import { CRM_SUB_NAV_ITEMS } from '@/features/crm/constants/crmVocabulary';
import { cn } from '@/lib/utils/cn';

/**
 * Shared sub-navigation across Phase 4 CRM Core and Pipeline modules.
 */
export function CrmSubNav({ className }) {
  return (
    <nav
      aria-label="CRM sections"
      className={cn(
        'flex flex-wrap items-center gap-1.5 rounded-none border border-surface-border bg-surface-white p-1.5',
        className
      )}
    >
      {CRM_SUB_NAV_ITEMS.map((item) => (
        <NavLink
          key={item.id}
          to={item.to}
          end={item.end}
          className={({ isActive }) =>
            cn(
              'rounded-md px-3 py-1.5 text-xs font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-blue focus-visible:ring-offset-2 sm:text-sm',
              isActive
                ? 'bg-navy-950 text-white'
                : 'text-ink-muted hover:bg-surface-canvas hover:text-navy-950'
            )
          }
        >
          {item.label}
        </NavLink>
      ))}
    </nav>
  );
}
