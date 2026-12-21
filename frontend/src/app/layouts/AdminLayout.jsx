import { PortalShell } from '@/app/layouts/PortalShell';
import { useOptionalAuth } from '@/features/auth/hooks/useAuth';
import { getAdminPortalIdentity, getPortalNavigation } from '@/lib/constants/navigation';
import { PORTALS } from '@/lib/constants/roles';
import { useLocation } from 'react-router-dom';

export function AdminLayout({ children }) {
  const auth = useOptionalAuth();
  const { pathname } = useLocation();
  const navItems = getPortalNavigation(PORTALS.ADMIN, auth?.user);
  const { portalName, sidebarSubtitle } = getAdminPortalIdentity(auth?.user);

  const currentItem = navItems.find((item) =>
    item.end ? pathname === item.to : pathname === item.to || pathname.startsWith(`${item.to}/`)
  );

  const breadcrumbs = currentItem
    ? [
        { label: 'Friendship', to: '/' },
        { label: portalName },
        { label: currentItem.label },
      ]
    : [{ label: 'Friendship', to: '/' }, { label: portalName }];

  return (
    <PortalShell
      portal={PORTALS.ADMIN}
      portalName={portalName}
      portalBadge="Internal Staff"
      badgeVariant="internal"
      sidebarSubtitle={sidebarSubtitle}
      navItems={navItems}
      breadcrumbs={breadcrumbs}
      userLabel="Staff Session"
    >
      {children}
    </PortalShell>
  );
}
