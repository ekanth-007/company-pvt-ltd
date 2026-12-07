import { PortalShell } from '@/app/layouts/PortalShell';
import { useOptionalAuth } from '@/features/auth/hooks/useAuth';
import { getPortalNavigation } from '@/lib/constants/navigation';
import { PORTALS } from '@/lib/constants/roles';

export function AdminLayout({ children }) {
  const auth = useOptionalAuth();
  const navItems = getPortalNavigation(PORTALS.ADMIN, auth?.user);

  return (
    <PortalShell
      portal={PORTALS.ADMIN}
      portalName="Admin Portal"
      portalBadge="Internal Staff"
      badgeVariant="internal"
      sidebarSubtitle="Business Operations"
      navItems={navItems}
      breadcrumbs={[{ label: 'Friendship', to: '/' }, { label: 'Admin Portal' }]}
      userLabel="Staff Session"
    >
      {children}
    </PortalShell>
  );
}
