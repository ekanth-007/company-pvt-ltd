import {
  FileCheck2,
  FolderKanban,
  LayoutDashboard,
  LifeBuoy,
  Receipt,
  UserCircle2,
} from 'lucide-react';
import { PortalShell } from '@/app/layouts/PortalShell';

const CLIENT_NAV_ITEMS = [
  { to: '/client', label: 'Dashboard', icon: LayoutDashboard, end: true },
  { to: '/client/projects', label: 'Projects & Milestones', icon: FolderKanban },
  { to: '/client/documents', label: 'Shared Deliverables', icon: FileCheck2 },
  { to: '/client/billing', label: 'Quotations & Invoices', icon: Receipt },
  { to: '/client/support', label: 'Support Tickets', icon: LifeBuoy },
  { to: '/client/profile', label: 'Profile', icon: UserCircle2 },
];

export function ClientLayout({ children }) {
  return (
    <PortalShell
      portalName="Client Portal"
      portalBadge="Client-Visible Workspace"
      badgeVariant="success"
      sidebarSubtitle="Client Engagement"
      navItems={CLIENT_NAV_ITEMS}
      breadcrumbs={[{ label: 'Friendship', to: '/' }, { label: 'Client Portal' }]}
      userLabel="Client Session"
    >
      {children}
    </PortalShell>
  );
}
