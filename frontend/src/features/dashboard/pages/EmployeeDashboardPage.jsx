import { Link } from 'react-router-dom';
import {
  AlertTriangle,
  ArrowRight,
  Bell,
  CalendarClock,
  CheckSquare,
  FolderKanban,
  UserCheck,
} from 'lucide-react';
import { EmptyState } from '@/components/feedback/EmptyState';
import { ErrorState } from '@/components/feedback/ErrorState';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from '@/components/ui/Card';
import { Skeleton } from '@/components/ui/Skeleton';
import { PortalShellBanner } from '@/features/dashboard/components/PortalShellBanner';
import { StructuralSectionGrid } from '@/features/dashboard/components/StructuralSectionGrid';
import { useEmployeeDashboard } from '@/features/employee/hooks/useEmployeeQueries';
import {
  API_CONTRACT_PENDING_CODE,
  getEmployeeConfig,
} from '@/features/employee/services/employeeService';
import {
  formatTaskDate,
  getTaskPriorityMeta,
  getTaskStatusMeta,
  isTaskOverdue,
} from '@/features/tasks/constants/taskVocabulary';
import { useDocumentTitle } from '@/hooks/useDocumentTitle';
import {
  EMPLOYEE_NAV_ITEMS,
  getPortalNavigation,
  getPortalProfilePath,
} from '@/lib/constants/navigation';
import { PORTALS } from '@/lib/constants/roles';

function DashboardWorkloadSkeleton() {
  return (
    <div className="space-y-6" role="status" aria-label="Loading employee workload">
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {Array.from({ length: 4 }).map((_, idx) => (
          <Card key={idx}>
            <CardHeader className="space-y-2 pb-2">
              <Skeleton className="h-4 w-28" />
              <Skeleton className="h-8 w-16" />
            </CardHeader>
            <CardContent>
              <Skeleton className="h-3.5 w-36" />
            </CardContent>
          </Card>
        ))}
      </div>
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <Skeleton className="h-5 w-40" />
          </CardHeader>
          <CardContent className="space-y-3">
            <Skeleton className="h-14 w-full" />
            <Skeleton className="h-14 w-full" />
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <Skeleton className="h-5 w-40" />
          </CardHeader>
          <CardContent className="space-y-3">
            <Skeleton className="h-14 w-full" />
            <Skeleton className="h-14 w-full" />
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

/**
 * Phase 7 Employee Portal Dashboard (`/employee`).
 * Displays API-authorized assigned workload KPIs, upcoming due dates, and active tasks,
 * or explicit API_CONTRACT_PENDING notices when unconfigured.
 */
export function EmployeeDashboardPage({ user = null, isLoading = false }) {
  useDocumentTitle('Employee Dashboard');

  const { hasDashboardContract } = getEmployeeConfig();
  const dashboardQuery = useEmployeeDashboard({ enabled: !isLoading });

  const navItems = user ? getPortalNavigation(PORTALS.EMPLOYEE, user) : EMPLOYEE_NAV_ITEMS;
  const moduleItems = navItems.filter((item) => !item.end);

  const isContractPending =
    dashboardQuery.error?.code === API_CONTRACT_PENDING_CODE ||
    (!hasDashboardContract && !dashboardQuery.isSuccess && !dashboardQuery.isError);

  const data = dashboardQuery.data;
  const isWorkloadLoading = isLoading || dashboardQuery.isPending;

  const kpiCards = data
    ? [
        {
          id: 'active-projects',
          label: 'Active Projects',
          value: data.summary?.activeProjectsCount ?? 0,
          detail: 'Assigned active delivery engagements',
          icon: FolderKanban,
          to: '/employee/projects',
          cta: 'View My Projects',
        },
        {
          id: 'open-tasks',
          label: 'Open Tasks',
          value: data.summary?.openTasksCount ?? 0,
          detail: 'Assigned tasks not yet completed',
          icon: CheckSquare,
          to: '/employee/tasks',
          cta: 'View My Tasks',
        },
        {
          id: 'upcoming-due',
          label: 'Upcoming Due Dates',
          value: data.summary?.dueSoonCount ?? 0,
          detail: 'Scheduled deadlines in queue',
          icon: CalendarClock,
          to: '/employee/tasks',
          cta: 'Review Deadlines',
        },
        {
          id: 'overdue-tasks',
          label: 'Overdue Tasks',
          value: data.summary?.overdueTasksCount ?? 0,
          detail: 'Past due date requiring attention',
          icon: AlertTriangle,
          to: '/employee/tasks',
          cta: 'Inspect Overdue',
        },
      ]
    : [];

  return (
    <div className="space-y-6">
      <PortalShellBanner
        title="Employee Dashboard"
        subtitle="Delivery workspace for your assigned projects, tasks, upcoming due dates, team directory, documents, and notification center."
        phaseBadge="Phase 7 Employee Portal"
        user={user}
        isLoading={isLoading}
        boundaryTitle="API-Authorized Employee Records"
        boundaryMessage="Employee views display only projects, tasks, attendance records, and leave requests authorized for your account by the backend."
        boundaryVariant="info"
        apiReadinessTitle={isContractPending ? 'API Contract Pending' : undefined}
        apiReadinessMessage={
          isContractPending
            ? 'Configure VITE_EMPLOYEE_DASHBOARD_ENDPOINT once the employee portal API is approved. No simulated task counts or placeholder schedules are shown.'
            : undefined
        }
        secondaryAction={{
          label: 'Profile',
          to: getPortalProfilePath(PORTALS.EMPLOYEE),
          icon: UserCheck,
        }}
      />

      <section aria-labelledby="employee-summary-heading" className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 id="employee-summary-heading" className="text-lg font-semibold text-navy-950">
              Assigned Workload &amp; Due Dates
            </h2>
            <p className="text-sm text-ink-muted">
              Server-authorized summary of your active projects, open tasks, and upcoming deadlines.
            </p>
          </div>
          {data?.summary?.unreadNotificationsCount > 0 ? (
            <Button variant="outline" size="sm" asChild>
              <Link to="/employee/notifications">
                <Bell className="h-4 w-4" aria-hidden="true" />
                <span>{data.summary.unreadNotificationsCount} unread notifications</span>
              </Link>
            </Button>
          ) : null}
        </div>

        {isWorkloadLoading ? (
          <DashboardWorkloadSkeleton />
        ) : dashboardQuery.isError ? (
          <ErrorState
            title={
              isContractPending
                ? 'Employee Dashboard API Contract Pending'
                : 'Unable to load employee workload'
            }
            description={dashboardQuery.error?.message}
            onRetry={() => dashboardQuery.refetch()}
          />
        ) : data ? (
          <div className="space-y-6">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
              {kpiCards.map((kpi) => {
                const Icon = kpi.icon;
                return (
                  <Card key={kpi.id} className="flex flex-col justify-between">
                    <CardHeader className="space-y-2 pb-3">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-semibold font-mono text-ink-muted">
                          {kpi.label}
                        </span>
                        <span className="inline-flex h-8 w-8 items-center justify-center rounded-md bg-brand-blue/10 text-brand-blue">
                          <Icon className="h-4 w-4" aria-hidden="true" />
                        </span>
                      </div>
                      <p className="text-2xl font-bold tracking-tight text-navy-950">{kpi.value}</p>
                    </CardHeader>
                    <CardContent className="pb-3">
                      <p className="text-xs text-ink-muted">{kpi.detail}</p>
                    </CardContent>
                    <CardFooter className="py-3">
                      <Link
                        to={kpi.to}
                        className="inline-flex items-center gap-1.5 text-xs font-semibold text-brand-blue hover:text-navy-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-blue focus-visible:ring-offset-2"
                      >
                        <span>{kpi.cta}</span>
                        <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                      </Link>
                    </CardFooter>
                  </Card>
                );
              })}
            </div>

            <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
              <Card>
                <CardHeader>
                  <CardTitle className="text-base">Upcoming Due Dates</CardTitle>
                  <CardDescription>
                    Assigned open tasks ordered by scheduled due date.
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  {data.upcomingDueTasks?.length ? (
                    <ul className="space-y-3">
                      {data.upcomingDueTasks.map((task) => {
                        const statusMeta = getTaskStatusMeta(task.status);
                        const overdue = isTaskOverdue(task);
                        return (
                          <li
                            key={task.id}
                            className="flex flex-wrap items-center justify-between gap-3 rounded-none border border-surface-border bg-surface-canvas/50 p-3"
                          >
                            <div className="min-w-0 space-y-1">
                              <Link
                                to={`/employee/tasks/${task.id}`}
                                className="block truncate text-sm font-semibold text-brand-blue hover:text-navy-800 hover:underline"
                              >
                                {task.title}
                              </Link>
                              <p className="text-xs text-ink-muted">
                                {task.projectName || 'Assigned Task'} · Due{' '}
                                {formatTaskDate(task.dueDate)}
                              </p>
                            </div>
                            <div className="flex flex-wrap items-center gap-1.5">
                              {overdue ? <Badge variant="danger">Overdue</Badge> : null}
                              <Badge variant={statusMeta.variant}>{statusMeta.label}</Badge>
                            </div>
                          </li>
                        );
                      })}
                    </ul>
                  ) : (
                    <EmptyState
                      title="No upcoming due dates"
                      description="You have no open tasks with scheduled deadlines."
                      className="py-6"
                    />
                  )}
                </CardContent>
              </Card>

              <Card>
                <CardHeader className="flex flex-row items-center justify-between gap-2">
                  <div>
                    <CardTitle className="text-base">Active Assigned Tasks</CardTitle>
                    <CardDescription>
                      Your active queue for quick status updates and comments.
                    </CardDescription>
                  </div>
                  <Button variant="outline" size="sm" asChild>
                    <Link to="/employee/tasks">All Tasks</Link>
                  </Button>
                </CardHeader>
                <CardContent>
                  {data.activeTasks?.length ? (
                    <ul className="space-y-3">
                      {data.activeTasks.map((task) => {
                        const statusMeta = getTaskStatusMeta(task.status);
                        const priorityMeta = getTaskPriorityMeta(task.priority);
                        return (
                          <li
                            key={task.id}
                            className="flex flex-wrap items-center justify-between gap-3 rounded-none border border-surface-border bg-surface-white p-3"
                          >
                            <div className="min-w-0 space-y-1">
                              <Link
                                to={`/employee/tasks/${task.id}`}
                                className="block truncate text-sm font-semibold text-navy-950 hover:text-brand-blue hover:underline"
                              >
                                {task.title}
                              </Link>
                              <p className="text-xs text-ink-muted">{task.projectName || '—'}</p>
                            </div>
                            <div className="flex flex-wrap items-center gap-1.5">
                              <Badge variant={priorityMeta.variant}>{priorityMeta.label}</Badge>
                              <Badge variant={statusMeta.variant}>{statusMeta.label}</Badge>
                            </div>
                          </li>
                        );
                      })}
                    </ul>
                  ) : (
                    <EmptyState
                      title="No active tasks"
                      description="No active tasks are currently assigned to your account."
                      className="py-6"
                    />
                  )}
                </CardContent>
              </Card>
            </div>

            {data.assignedProjects?.length ? (
              <Card>
                <CardHeader className="flex flex-row items-center justify-between gap-2">
                  <div>
                    <CardTitle className="text-base">My Assigned Projects</CardTitle>
                    <CardDescription>
                      Active delivery workspaces linked to your account.
                    </CardDescription>
                  </div>
                  <Button variant="outline" size="sm" asChild>
                    <Link to="/employee/projects">All Projects</Link>
                  </Button>
                </CardHeader>
                <CardContent>
                  <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                    {data.assignedProjects.map((proj) => (
                      <Link
                        key={proj.id}
                        to={`/employee/projects/${proj.id}`}
                        className="block rounded-md border border-surface-border bg-surface-canvas/50 p-3 transition-colors hover:border-brand-blue/40 hover:bg-surface-canvas"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="truncate text-sm font-semibold text-navy-950">
                            {proj.name}
                          </span>
                          <Badge variant="neutral">{proj.status || 'ACTIVE'}</Badge>
                        </div>
                        <p className="mt-1 truncate text-xs text-ink-muted">
                          {proj.clientName || 'Client Project'}
                          {proj.progressPercent != null ? ` · ${proj.progressPercent}% complete` : ''}
                        </p>
                      </Link>
                    ))}
                  </div>
                </CardContent>
              </Card>
            ) : null}
          </div>
        ) : null}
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
