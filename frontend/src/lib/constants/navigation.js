import {
  BarChart3,
  Bell,
  Briefcase,
  Building2,
  CalendarCheck,
  CalendarClock,
  CheckSquare,
  ClipboardCheck,
  FileCheck2,
  FileText,
  FolderKanban,
  Inbox,
  LayoutDashboard,
  LifeBuoy,
  Receipt,
  Settings,
  ShieldCheck,
  Target,
  UserCheck,
  UserCircle2,
  Users,
} from 'lucide-react';
import { PORTALS, ROLES } from '@/lib/constants/roles';

/**
 * Role-aware & permission-aware navigation definitions for Friendship portals.
 * Frontend navigation filtering is strictly a UX control; the Spring Boot backend
 * enforces all authentication, role, permission, and record-level authorization.
 */

export const ADMIN_NAV_ITEMS = Object.freeze([
  {
    id: 'admin-dashboard',
    to: '/admin',
    label: 'Dashboard',
    icon: LayoutDashboard,
    end: true,
    category: 'Overview',
    description: 'Role-scoped operational overview awaiting Phases 4–9 API metrics.',
    apiStatus: 'Phases 4–9 API pending',
    allowedRoles: [
      ROLES.SUPER_ADMIN,
      ROLES.ADMIN,
      ROLES.SALES_MANAGER,
      ROLES.PROJECT_MANAGER,
      ROLES.DEVELOPER,
    ],
    requiredPermissions: [],
  },
  {
    id: 'admin-crm',
    to: '/admin/crm',
    label: 'CRM & Leads',
    icon: Building2,
    category: 'CRM & Sales',
    description: 'Leads, contacts, organizations, and qualification workflows.',
    apiStatus: 'Phase 4 API pending',
    allowedRoles: [ROLES.SUPER_ADMIN, ROLES.ADMIN, ROLES.SALES_MANAGER],
    requiredPermissions: ['crm:read'],
  },
  {
    id: 'admin-enquiries',
    to: '/admin/enquiries',
    label: 'Enquiries',
    icon: Inbox,
    category: 'CRM & Sales',
    description: 'Inbound website and direct business enquiries awaiting triage.',
    apiStatus: 'Phase 4 API pending',
    allowedRoles: [ROLES.SUPER_ADMIN, ROLES.ADMIN, ROLES.SALES_MANAGER],
    requiredPermissions: ['enquiries:read'],
  },
  {
    id: 'admin-opportunities',
    to: '/admin/opportunities',
    label: 'Opportunities & Pipeline',
    icon: Target,
    category: 'CRM & Sales',
    description: 'Opportunity stages, sales pipeline views, and sales activities.',
    apiStatus: 'Phase 4 API pending',
    allowedRoles: [ROLES.SUPER_ADMIN, ROLES.ADMIN, ROLES.SALES_MANAGER],
    requiredPermissions: ['opportunities:read'],
  },
  {
    id: 'admin-sales',
    to: '/admin/sales',
    label: 'Sales & Quotations',
    icon: Briefcase,
    category: 'CRM & Sales',
    description: 'Server-calculated quotations, approvals, and printable previews.',
    apiStatus: 'Phase 5 API pending',
    allowedRoles: [ROLES.SUPER_ADMIN, ROLES.ADMIN, ROLES.SALES_MANAGER],
    requiredPermissions: ['quotations:read'],
  },
  {
    id: 'admin-clients',
    to: '/admin/clients',
    label: 'Clients',
    icon: Users,
    category: 'CRM & Sales',
    description: 'Client organizations, contacts, contracts, and engagement history.',
    apiStatus: 'Phase 5 API pending',
    allowedRoles: [ROLES.SUPER_ADMIN, ROLES.ADMIN, ROLES.SALES_MANAGER, ROLES.PROJECT_MANAGER],
    requiredPermissions: ['clients:read'],
  },
  {
    id: 'admin-projects',
    to: '/admin/projects',
    label: 'Projects',
    icon: FolderKanban,
    category: 'Delivery',
    description: 'Project tracking, milestone timelines, and delivery progress.',
    apiStatus: 'Phase 6 API pending',
    allowedRoles: [ROLES.SUPER_ADMIN, ROLES.ADMIN, ROLES.PROJECT_MANAGER, ROLES.DEVELOPER],
    requiredPermissions: ['projects:read'],
  },
  {
    id: 'admin-tasks',
    to: '/admin/tasks',
    label: 'Tasks',
    icon: CheckSquare,
    category: 'Delivery',
    description: 'Task boards, assignments, comments, and overdue tracking.',
    apiStatus: 'Phase 6 API pending',
    allowedRoles: [ROLES.SUPER_ADMIN, ROLES.ADMIN, ROLES.PROJECT_MANAGER, ROLES.DEVELOPER],
    requiredPermissions: ['tasks:read'],
  },
  {
    id: 'admin-team',
    to: '/admin/team',
    label: 'Team',
    icon: UserCheck,
    category: 'Delivery',
    description: 'Internal staff directory, delivery assignments, and employee records.',
    apiStatus: 'Phase 7 API pending',
    allowedRoles: [ROLES.SUPER_ADMIN, ROLES.ADMIN, ROLES.PROJECT_MANAGER, ROLES.DEVELOPER],
    requiredPermissions: ['team:read'],
  },
  {
    id: 'admin-documents',
    to: '/admin/documents',
    label: 'Documents',
    icon: FileText,
    category: 'Delivery',
    description: 'Role-authorized project files, contracts, and shared deliverables.',
    apiStatus: 'Phase 6 API pending',
    allowedRoles: [
      ROLES.SUPER_ADMIN,
      ROLES.ADMIN,
      ROLES.SALES_MANAGER,
      ROLES.PROJECT_MANAGER,
      ROLES.DEVELOPER,
    ],
    requiredPermissions: ['documents:read'],
  },
  {
    id: 'admin-support',
    to: '/admin/support',
    label: 'Support',
    icon: LifeBuoy,
    category: 'Operations',
    description: 'Support ticket queue with separated client replies and internal notes.',
    apiStatus: 'Phase 9 API pending',
    allowedRoles: [ROLES.SUPER_ADMIN, ROLES.ADMIN, ROLES.PROJECT_MANAGER, ROLES.DEVELOPER],
    requiredPermissions: ['support:read'],
  },
  {
    id: 'admin-billing',
    to: '/admin/billing',
    label: 'Billing',
    icon: Receipt,
    category: 'Operations',
    description: 'Server-returned invoices, payment records, and receipt metadata.',
    apiStatus: 'Phase 9 API pending',
    allowedRoles: [ROLES.SUPER_ADMIN, ROLES.ADMIN, ROLES.SALES_MANAGER],
    requiredPermissions: ['billing:read'],
  },
  {
    id: 'admin-reports',
    to: '/admin/reports',
    label: 'Reports & Analytics',
    icon: BarChart3,
    category: 'Operations',
    description: 'Server-sourced sales, delivery, support, and finance reporting.',
    apiStatus: 'Phase 9 API pending',
    allowedRoles: [ROLES.SUPER_ADMIN, ROLES.ADMIN, ROLES.SALES_MANAGER, ROLES.PROJECT_MANAGER],
    requiredPermissions: ['reports:read'],
  },
  {
    id: 'admin-notifications',
    to: '/admin/notifications',
    label: 'Notifications',
    icon: Bell,
    category: 'Operations',
    description: 'Activity alerts, unread status indicators, and record deep links.',
    apiStatus: 'Phase 9 API pending',
    allowedRoles: [
      ROLES.SUPER_ADMIN,
      ROLES.ADMIN,
      ROLES.SALES_MANAGER,
      ROLES.PROJECT_MANAGER,
      ROLES.DEVELOPER,
    ],
    requiredPermissions: [],
  },
  {
    id: 'admin-users',
    to: '/admin/users',
    label: 'Users & Roles',
    icon: ShieldCheck,
    category: 'Administration',
    description: 'Staff/client user accounts, role assignments, and permission views.',
    apiStatus: 'Phase 10 API pending',
    allowedRoles: [ROLES.SUPER_ADMIN, ROLES.ADMIN],
    requiredPermissions: ['users:read'],
  },
  {
    id: 'admin-settings',
    to: '/admin/settings',
    label: 'Settings',
    icon: Settings,
    category: 'Administration',
    description: 'Organization preferences, notifications, and platform configuration.',
    apiStatus: 'Phase 10 API pending',
    allowedRoles: [ROLES.SUPER_ADMIN, ROLES.ADMIN],
    requiredPermissions: ['settings:read'],
  },
]);

export const EMPLOYEE_NAV_ITEMS = Object.freeze([
  {
    id: 'employee-dashboard',
    to: '/employee',
    label: 'Dashboard',
    icon: LayoutDashboard,
    end: true,
    category: 'Overview',
    description: 'Assigned workload overview and upcoming due dates.',
    apiStatus: 'Phase 7 API pending',
    allowedRoles: [ROLES.EMPLOYEE],
    requiredPermissions: [],
  },
  {
    id: 'employee-projects',
    to: '/employee/projects',
    label: 'My Projects',
    icon: FolderKanban,
    category: 'Delivery',
    description: 'Projects assigned to your account with milestone visibility.',
    apiStatus: 'Phase 7 API pending',
    allowedRoles: [ROLES.EMPLOYEE],
    requiredPermissions: ['projects:read'],
  },
  {
    id: 'employee-tasks',
    to: '/employee/tasks',
    label: 'My Tasks',
    icon: CheckSquare,
    category: 'Delivery',
    description: 'Assigned tasks, priority filters, and permitted status updates.',
    apiStatus: 'Phase 7 API pending',
    allowedRoles: [ROLES.EMPLOYEE],
    requiredPermissions: ['tasks:read'],
  },
  {
    id: 'employee-team',
    to: '/employee/team',
    label: 'Team Directory',
    icon: Users,
    category: 'Workspace',
    description: 'Colleagues and project team contacts.',
    apiStatus: 'Phase 7 API pending',
    allowedRoles: [ROLES.EMPLOYEE],
    requiredPermissions: ['team:read'],
  },
  {
    id: 'employee-documents',
    to: '/employee/documents',
    label: 'Documents',
    icon: FileText,
    category: 'Workspace',
    description: 'Authorized project documents and delivery guidelines.',
    apiStatus: 'Phase 7 API pending',
    allowedRoles: [ROLES.EMPLOYEE],
    requiredPermissions: ['documents:read'],
  },
  {
    id: 'employee-attendance',
    to: '/employee/attendance',
    label: 'Attendance',
    icon: CalendarCheck,
    category: 'HR & Policy',
    description: 'Attendance tracking enabled only when backend policy APIs are documented.',
    apiStatus: 'Backend policy & API pending',
    allowedRoles: [ROLES.EMPLOYEE],
    requiredPermissions: ['attendance:read'],
  },
  {
    id: 'employee-leave',
    to: '/employee/leave-requests',
    label: 'Leave Requests',
    icon: CalendarClock,
    category: 'HR & Policy',
    description: 'Leave requests enabled only when backend policy APIs are documented.',
    apiStatus: 'Backend policy & API pending',
    allowedRoles: [ROLES.EMPLOYEE],
    requiredPermissions: ['leave:read'],
  },
  {
    id: 'employee-notifications',
    to: '/employee/notifications',
    label: 'Notifications',
    icon: Bell,
    category: 'Account',
    description: 'Task assignments, project updates, and notification center.',
    apiStatus: 'Phase 7/9 API pending',
    allowedRoles: [ROLES.EMPLOYEE],
    requiredPermissions: [],
  },
  {
    id: 'employee-profile',
    to: '/employee/profile',
    label: 'Profile',
    icon: UserCheck,
    category: 'Account',
    description: 'Employee profile details and notification preferences.',
    apiStatus: 'Phase 7 API pending',
    allowedRoles: [ROLES.EMPLOYEE],
    requiredPermissions: [],
  },
]);

export const CLIENT_NAV_ITEMS = Object.freeze([
  {
    id: 'client-dashboard',
    to: '/client',
    label: 'Dashboard',
    icon: LayoutDashboard,
    end: true,
    category: 'Overview',
    description: 'Client-visible engagement summary for active projects and updates.',
    apiStatus: 'Phase 8 API pending',
    allowedRoles: [ROLES.CLIENT],
    requiredPermissions: [],
  },
  {
    id: 'client-projects',
    to: '/client/projects',
    label: 'Projects & Milestones',
    icon: FolderKanban,
    category: 'Engagement',
    description: 'Client-approved project progress, milestones, and timelines.',
    apiStatus: 'Phase 8 API pending',
    allowedRoles: [ROLES.CLIENT],
    requiredPermissions: ['client.projects:read'],
  },
  {
    id: 'client-documents',
    to: '/client/documents',
    label: 'Shared Deliverables',
    icon: FileCheck2,
    category: 'Engagement',
    description: 'Deliverables and documents explicitly shared for client access.',
    apiStatus: 'Phase 8 API pending',
    allowedRoles: [ROLES.CLIENT],
    requiredPermissions: ['client.documents:read'],
  },
  {
    id: 'client-billing',
    to: '/client/billing',
    label: 'Quotations & Invoices',
    icon: Receipt,
    category: 'Commercial',
    description: 'Approved quotations, contracts, invoices, and server-returned payment status.',
    apiStatus: 'Phase 8/9 API pending',
    allowedRoles: [ROLES.CLIENT],
    requiredPermissions: ['client.billing:read'],
  },
  {
    id: 'client-approvals',
    to: '/client/approvals',
    label: 'Approvals & Feedback',
    icon: ClipboardCheck,
    category: 'Engagement',
    description: 'Server-confirmed deliverable sign-offs and engagement feedback.',
    apiStatus: 'Phase 8 API pending',
    allowedRoles: [ROLES.CLIENT],
    requiredPermissions: ['client.approvals:read'],
  },
  {
    id: 'client-support',
    to: '/client/support',
    label: 'Support Tickets',
    icon: LifeBuoy,
    category: 'Support',
    description: 'Create and track client-visible support requests and replies.',
    apiStatus: 'Phase 8/9 API pending',
    allowedRoles: [ROLES.CLIENT],
    requiredPermissions: ['client.support:read'],
  },
  {
    id: 'client-notifications',
    to: '/client/notifications',
    label: 'Notifications',
    icon: Bell,
    category: 'Account',
    description: 'Milestone updates, approval requests, and billing notifications.',
    apiStatus: 'Phase 8/9 API pending',
    allowedRoles: [ROLES.CLIENT],
    requiredPermissions: [],
  },
  {
    id: 'client-profile',
    to: '/client/profile',
    label: 'Profile',
    icon: UserCircle2,
    category: 'Account',
    description: 'Client contact profile and notification preferences.',
    apiStatus: 'Phase 8 API pending',
    allowedRoles: [ROLES.CLIENT],
    requiredPermissions: [],
  },
]);

function normalizePortalKey(portal) {
  if (!portal) return '';
  return String(portal).trim().toUpperCase();
}

function normalizePermissionKey(permission) {
  return String(permission || '')
    .trim()
    .toLowerCase()
    .replace(/\./g, ':');
}

function extractUserRoles(user) {
  if (!user || typeof user !== 'object') return [];
  const rawRoles = [];
  if (Array.isArray(user.roles)) {
    rawRoles.push(...user.roles);
  }
  if (typeof user.role === 'string' && user.role.trim()) {
    rawRoles.push(user.role);
  }
  return Array.from(
    new Set(rawRoles.map((role) => String(role).trim().toUpperCase()).filter(Boolean))
  );
}

function getBaseItemsForPortal(portalKey) {
  switch (portalKey) {
    case PORTALS.ADMIN:
      return ADMIN_NAV_ITEMS;
    case PORTALS.EMPLOYEE:
      return EMPLOYEE_NAV_ITEMS;
    case PORTALS.CLIENT:
      return CLIENT_NAV_ITEMS;
    default:
      return [];
  }
}

function matchesUserPermissions(item, userPermissions) {
  if (!Array.isArray(userPermissions)) {
    return true;
  }

  const normalizedUserPerms = new Set(userPermissions.map(normalizePermissionKey).filter(Boolean));
  if (normalizedUserPerms.has('*') || normalizedUserPerms.has('all')) {
    return true;
  }

  const required = item.requiredPermissions || [];
  if (required.length === 0) {
    return true;
  }

  return required.some((perm) => normalizedUserPerms.has(normalizePermissionKey(perm)));
}

/**
 * Returns navigation items visible to `user` in the given `portal`,
 * filtered by backend-provided roles and optional `user.permissions`.
 *
 * @param {string} portal - One of PORTALS.ADMIN, PORTALS.EMPLOYEE, PORTALS.CLIENT.
 * @param {object | null | undefined} user - Authenticated user profile from backend.
 * @returns {Array<object>}
 */
export function getPortalNavigation(portal, user) {
  const portalKey = normalizePortalKey(portal);
  const baseItems = getBaseItemsForPortal(portalKey);
  if (baseItems.length === 0) {
    return [];
  }

  const userRoles = extractUserRoles(user);
  if (userRoles.length === 0) {
    return [];
  }

  const hasPermissionsList = Array.isArray(user?.permissions);

  return baseItems.filter((item) => {
    const roleAllowed = item.allowedRoles.some((allowedRole) => userRoles.includes(allowedRole));
    if (!roleAllowed) {
      return false;
    }
    if (!hasPermissionsList) {
      return true;
    }
    return matchesUserPermissions(item, user.permissions);
  });
}

/**
 * Returns the notification center path for a given portal.
 * @param {string} portal
 * @returns {string}
 */
export function getPortalNotificationsPath(portal) {
  switch (normalizePortalKey(portal)) {
    case PORTALS.ADMIN:
      return '/admin/notifications';
    case PORTALS.EMPLOYEE:
      return '/employee/notifications';
    case PORTALS.CLIENT:
      return '/client/notifications';
    default:
      return '/auth/sign-in';
  }
}

/**
 * Returns the profile path for a given portal.
 * @param {string} portal
 * @returns {string}
 */
export function getPortalProfilePath(portal) {
  switch (normalizePortalKey(portal)) {
    case PORTALS.ADMIN:
      return '/admin/profile';
    case PORTALS.EMPLOYEE:
      return '/employee/profile';
    case PORTALS.CLIENT:
      return '/client/profile';
    default:
      return '/auth/sign-in';
  }
}
