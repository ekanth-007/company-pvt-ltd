import { PortalShell } from '@/app/layouts/PortalShell';
import { useOptionalAuth } from '@/features/auth/hooks/useAuth';
import { getPortalNavigation } from '@/lib/constants/navigation';
import { PORTALS } from '@/lib/constants/roles';

export function ClientLayout({ children }) {
  const auth = useOptionalAuth();
  const navItems = getPortalNavigation(PORTALS.CLIENT, auth?.user);

  return (
    <PortalShell
      portal={PORTALS.CLIENT}
      portalName="Client Portal"
      portalBadge="Dedicated Client Workspace"
      badgeVariant="success"
      sidebarSubtitle="Client Engagement"
      navItems={navItems}
      breadcrumbs={[{ label: 'Client Portal', to: '/client' }]}
      userLabel="Client Session"
      signInPath="/client/sign-in"
      brandTo="/client"
      hidePublicWebsiteLink
    >
      {children}
    </PortalShell>
  );
}
