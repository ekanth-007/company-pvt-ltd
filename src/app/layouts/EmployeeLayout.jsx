import { PortalShell } from '@/app/layouts/PortalShell';
import { useOptionalAuth } from '@/features/auth/hooks/useAuth';
import { getPortalNavigation } from '@/lib/constants/navigation';
import { PORTALS } from '@/lib/constants/roles';

export function EmployeeLayout({ children }) {
  const auth = useOptionalAuth();
  const navItems = getPortalNavigation(PORTALS.EMPLOYEE, auth?.user);

  return (
    <PortalShell
      portal={PORTALS.EMPLOYEE}
      portalName="Employee Portal"
      portalBadge="Internal Workspace"
      badgeVariant="info"
      sidebarSubtitle="Delivery & Team"
      navItems={navItems}
      breadcrumbs={[{ label: 'Friendship', to: '/' }, { label: 'Employee Portal' }]}
      userLabel="Employee Session"
    >
      {children}
    </PortalShell>
  );
}
