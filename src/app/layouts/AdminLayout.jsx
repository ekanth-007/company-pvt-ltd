import {
  BarChart3,
  Briefcase,
  Building2,
  FileText,
  FolderKanban,
  LayoutDashboard,
  LifeBuoy,
  Settings,
  Users,
} from 'lucide-react';
import { PortalShell } from '@/app/layouts/PortalShell';

const ADMIN_NAV_ITEMS = [
  { to: '/admin', label: 'Dashboard', icon: LayoutDashboard, end: true },
  { to: '/admin/crm', label: 'CRM & Leads', icon: Building2 },
  { to: '/admin/sales', label: 'Sales & Quotations', icon: Briefcase },
  { to: '/admin/projects', label: 'Projects & Tasks', icon: FolderKanban },
  { to: '/admin/clients', label: 'Clients', icon: Users },
  { to: '/admin/support', label: 'Support', icon: LifeBuoy },
  { to: '/admin/billing', label: 'Billing', icon: FileText },
  { to: '/admin/reports', label: 'Reports', icon: BarChart3 },
  { to: '/admin/settings', label: 'Settings', icon: Settings },
];

export function AdminLayout({ children }) {
  return (
    <PortalShell
      portalName="Admin Portal"
      portalBadge="Internal Staff"
      badgeVariant="internal"
      sidebarSubtitle="Business Operations"
      navItems={ADMIN_NAV_ITEMS}
      breadcrumbs={[{ label: 'Friendship', to: '/' }, { label: 'Admin Portal' }]}
      userLabel="Staff Session"
    >
      {children}
    </PortalShell>
  );
}
