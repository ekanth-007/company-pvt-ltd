import { Bell, UserCheck } from 'lucide-react';
import { Badge } from '@/components/ui/Badge';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/Card';
import { Skeleton } from '@/components/ui/Skeleton';
import { PortalShellBanner } from '@/features/dashboard/components/PortalShellBanner';
import { StructuralSectionGrid } from '@/features/dashboard/components/StructuralSectionGrid';
import { useDocumentTitle } from '@/hooks/useDocumentTitle';
import {
  EMPLOYEE_NAV_ITEMS,
  getPortalNavigation,
  getPortalNotificationsPath,
  getPortalProfilePath,
} from '@/lib/constants/navigation';
import { PORTALS } from '@/lib/constants/roles';

const EMPLOYEE_SUMMARY_SLOTS = [
  {
    id: 'assigned-projects',
    title: 'Assigned Projects',
    description: 'Projects linked to your delivery assignments and milestones.',
    status: 'Phase 7 API pending',
  },
  {
    id: 'my-tasks',
    title: 'Assigned Tasks',
    description: 'Active tasks, review queues, and permitted status updates.',
    status: 'Phase 7 API pending',
  },
  {
    id: 'due-dates',
    title: 'Upcoming Due Dates',
    description: 'Chronological schedule of server-confirmed task deadlines.',
    status: 'Phase 7 API pending',
  },
  {
    id: 'attendance-leave',
    title: 'Attendance & Leave',
    description: 'Controls remain inactive until HR policy endpoints are documented.',
    status: 'Policy & API pending',
  },
];

/**
 * Phase 3 structural dashboard shell for the Employee Portal (`/employee`).
 */
export function EmployeeDashboardPage({ user = null, isLoading = false }) {
  useDocumentTitle('Employee Dashboard');

  const navItems = user ? getPortalNavigation(PORTALS.EMPLOYEE, user) : EMPLOYEE_NAV_ITEMS;
  const moduleItems = navItems.filter((item) => !item.end);

  return (
    <div className="space-y-6">
      <PortalShellBanner
        title="Employee Dashboard"
        subtitle="Delivery workspace shell for your assigned projects, tasks, team directory, documents, and notification center."
        portalBadge="Internal Workspace"
        badgeVariant="info"
        phaseBadge="Phase 3 Structural Shell"
        user={user}
        isLoading={isLoading}
        boundaryTitle="API-Authorized Employee Records"
        boundaryMessage="Employee views display only records authorized for your account by the backend. Attendance and leave request workflows are gated until backend policy contracts exist."
        boundaryVariant="info"
        apiReadinessTitle="API Contract Pending"
        apiReadinessMessage="Workload summaries, assigned tasks, and due dates will render once employee portal APIs are connected. No simulated task counts or placeholder schedules are shown."
        primaryAction={{
          label: 'Notifications',
          to: getPortalNotificationsPath(PORTALS.EMPLOYEE),
          icon: Bell,
        }}
        secondaryAction={{
          label: 'Profile',
          to: getPortalProfilePath(PORTALS.EMPLOYEE),
          icon: UserCheck,
        }}
      />

      <section aria-labelledby="employee-summary-heading" className="space-y-4">
        <div>
          <h2 id="employee-summary-heading" className="text-lg font-semibold text-navy-950">
            Delivery Workload Slots
          </h2>
          <p className="text-sm text-ink-muted">
            Structural containers awaiting authorized employee workload data.
          </p>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {EMPLOYEE_SUMMARY_SLOTS.map((slot) => (
            <Card key={slot.id}>
              <CardHeader className="space-y-1.5 pb-3">
                <div className="flex items-center justify-between gap-2">
                  <CardTitle className="text-base">{slot.title}</CardTitle>
                  <Badge variant="neutral">Slot</Badge>
                </div>
                <CardDescription>{slot.description}</CardDescription>
              </CardHeader>
              <CardContent className="space-y-2.5">
                <div className="space-y-1.5" aria-hidden="true">
                  <Skeleton className="h-6 w-24" />
                  <Skeleton className="h-3 w-full" />
                </div>
                <p className="text-xs font-medium text-ink-muted">{slot.status}</p>
              </CardContent>
            </Card>
          ))}
        </div>
      </section>

      <StructuralSectionGrid
        heading="Employee Workspace Modules"
        description="Delivery and collaboration sections synchronized with Employee portal navigation."
        items={moduleItems}
        isLoading={isLoading}
        headingId="employee-modules-heading"
        emptyTitle="No Employee modules assigned"
        emptyDescription="Your current role or permission set does not include Employee portal modules."
      />
    </div>
  );
}
