import { NavLink } from 'react-router-dom';
import { cn } from '@/lib/utils/cn';

/**
 * Shared portal/site navigation link with visible active and focus states.
 */
export function NavLinkItem({ to, icon: Icon, label, end = false, onClick, className }) {
  return (
    <NavLink
      to={to}
      end={end}
      onClick={onClick}
      className={({ isActive }) =>
        cn(
          'flex items-center gap-2.5 border-l-2 px-3 py-2 text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-blue focus-visible:ring-offset-2',
          isActive
            ? 'border-brand-blue bg-brand-blue/10 text-navy-950 font-semibold'
            : 'border-transparent text-ink-primary hover:bg-surface-canvas hover:text-navy-950',
          className
        )
      }
    >
      {Icon ? <Icon className="h-4 w-4 shrink-0" aria-hidden="true" /> : null}
      <span className="truncate">{label}</span>
    </NavLink>
  );
}
