import {
  CheckSquare,
  FileText,
  FolderKanban,
  LayoutDashboard,
  UserCheck,
  Users,
} from 'lucide-react';
import { PortalShell } from '@/app/layouts/PortalShell';

const EMPLOYEE_NAV_ITEMS = [
  { to: '/employee', label: 'Dashboard', icon: LayoutDashboard, end: true },
  { to: '/employee/projects', label: 'My Projects', icon: FolderKanban },
  { to: '/employee/tasks', label: 'My Tasks', icon: CheckSquare },
  { to: '/employee/team', label: 'Team Directory', icon: Users },
  { to: '/employee/documents', label: 'Documents', icon: FileText },
  { to: '/employee/profile', label: 'Profile', icon: UserCheck },
];

export function EmployeeLayout({ children }) {
  return (
    <PortalShell
      portalName="Employee Portal"
      portalBadge="Internal Workspace"
      badgeVariant="info"
      sidebarSubtitle="Delivery & Team"
      navItems={EMPLOYEE_NAV_ITEMS}
      breadcrumbs={[{ label: 'Friendship', to: '/' }, { label: 'Employee Portal' }]}
      userLabel="Employee Session"
    >
      {children}
    </PortalShell>
  );
}
