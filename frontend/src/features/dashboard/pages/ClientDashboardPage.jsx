import * as React from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  Banknote,
  Bell,
  Calendar,
  CheckCircle2,
  ClipboardCheck,
  FileCheck2,
  FolderKanban,
  LifeBuoy,
  UserCircle2,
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
import { ClientBoundaryNotice } from '@/features/clientPortal/components/ClientBoundaryNotice';
import { useClientDashboard } from '@/features/clientPortal/hooks/useClientPortalQueries';
import {
  API_CONTRACT_PENDING_CODE,
  getClientPortalConfig,
} from '@/features/clientPortal/services/clientPortalService';
import { PortalShellBanner } from '@/features/dashboard/components/PortalShellBanner';
import { StructuralSectionGrid } from '@/features/dashboard/components/StructuralSectionGrid';
import {
  formatProjectDate,
  formatProjectDateRange,
  getDocumentCategoryLabel,
  getMilestoneStatusMeta,
  getProjectStatusMeta,
} from '@/features/projects/constants/projectVocabulary';
import { useDocumentTitle } from '@/hooks/useDocumentTitle';
import {
  CLIENT_NAV_ITEMS,
  getPortalNavigation,
  getPortalNotificationsPath,
  getPortalProfilePath,
} from '@/lib/constants/navigation';
import { PORTALS } from '@/lib/constants/roles';

function ClientDashboardSkeleton() {
  return (
    <div className="space-y-6" role="status" aria-label="Loading client engagement summary">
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
            <Skeleton className="h-5 w-48" />
          </CardHeader>
          <CardContent className="space-y-3">
            <Skeleton className="h-16 w-full" />
            <Skeleton className="h-16 w-full" />
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <Skeleton className="h-5 w-48" />
          </CardHeader>
          <CardContent className="space-y-3">
            <Skeleton className="h-16 w-full" />
            <Skeleton className="h-16 w-full" />
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

/**
 * Phase 8 Client Portal Dashboard (`/client`).
 * Strictly scoped to client-visible data: provides an organization and project switcher
 * when multiple engagements exist, project overview summary, milestone progress, and quick links.
 */
export function ClientDashboardPage({ user = null, isLoading = false }) {
  useDocumentTitle('Client Dashboard');

  const [selectedOrganizationId, setSelectedOrganizationId] = React.useState('');
  const [selectedProjectId, setSelectedProjectId] = React.useState('');

  const { hasDashboardContract } = getClientPortalConfig();
  const dashboardQuery = useClientDashboard({
    organizationId: selectedOrganizationId,
    projectId: selectedProjectId,
    enabled: !isLoading,
  });

  const navItems = user ? getPortalNavigation(PORTALS.CLIENT, user) : CLIENT_NAV_ITEMS;
  const moduleItems = navItems.filter((item) => !item.end);

  const isContractPending =
    dashboardQuery.error?.code === API_CONTRACT_PENDING_CODE ||
    (!hasDashboardContract && !dashboardQuery.isSuccess && !dashboardQuery.isError);

  const data = dashboardQuery.data;
  const isOverviewLoading = isLoading || dashboardQuery.isPending;

  const organizations = data?.organizations || [];
  const scopedProjects = data?.scopedProjects || data?.projects || [];
  const selectedProject = data?.selectedProject || null;
  const milestones = data?.milestones || [];
  const recentDeliverables = data?.recentDeliverables || [];

  const handleOrganizationChange = (orgId) => {
    setSelectedOrganizationId(orgId);
    setSelectedProjectId('');
  };

  const handleProjectChange = (projId) => {
    setSelectedProjectId(projId);
  };

  const kpiCards = data
    ? [
        {
          id: 'active-projects',
          label: 'Active Engagements',
          value: data.summary?.activeProjectsCount ?? 0,
          detail: 'Client-scoped active or planned projects',
          icon: FolderKanban,
          to: '/client/projects',
          cta: 'View All Projects',
        },
        {
          id: 'completed-milestones',
          label: 'Milestones Completed',
          value: `${data.summary?.completedMilestonesCount ?? 0}/${data.summary?.totalMilestonesCount ?? 0}`,
          detail: 'Approved milestone checkpoints on selected project',
          icon: CheckCircle2,
          to: selectedProject ? `/client/projects/${selectedProject.id}` : '/client/projects',
          cta: 'View Milestones',
        },
        {
          id: 'shared-deliverables',
          label: 'Shared Deliverables',
          value: data.summary?.sharedDeliverablesCount ?? 0,
          detail: 'Client-visible documents ready for review',
          icon: FileCheck2,
          to: '/client/documents',
          cta: 'Open Deliverables',
        },
        {
          id: 'unread-notifications',
          label: 'Unread Notifications',
          value: data.summary?.unreadNotificationsCount ?? 0,
          detail: 'Recent milestone and deliverable updates',
          icon: Bell,
          to: '/client/notifications',
          cta: 'Open Notifications',
        },
      ]
    : [];

  return (
    <div className="space-y-6">
      <PortalShellBanner
        title="Client Dashboard"
        subtitle="Client-visible engagement workspace for project progress, milestones, shared deliverables, quotations, invoices, approvals, and support."
        portalBadge="Client-Visible Workspace"
        badgeVariant="success"
        phaseBadge="Phase 8 Client Portal"
        user={user}
        isLoading={isLoading}
        boundaryTitle="Client-Visible Data Scope"
        boundaryMessage="Only client-approved project updates, shared deliverables, commercial documents, and client support conversations scoped to your organization are displayed here."
        boundaryVariant="success"
        apiReadinessTitle={isContractPending ? 'API Contract Pending' : undefined}
        apiReadinessMessage={
          isContractPending
            ? 'Configure VITE_CLIENT_DASHBOARD_ENDPOINT once the client portal API is approved. No simulated milestone figures are displayed.'
            : undefined
        }
        primaryAction={{
          label: 'Notifications',
          to: getPortalNotificationsPath(PORTALS.CLIENT),
          icon: Bell,
        }}
        secondaryAction={{
          label: 'Profile',
          to: getPortalProfilePath(PORTALS.CLIENT),
          icon: UserCircle2,
        }}
      />

      {data ? (
        <ClientBoundaryNotice
          organizations={organizations}
          projects={scopedProjects}
          selectedOrganizationId={data.selectedOrganizationId}
          selectedProjectId={data.selectedProjectId}
          onOrganizationChange={handleOrganizationChange}
          onProjectChange={handleProjectChange}
        />
      ) : null}

      <section aria-labelledby="client-summary-heading" className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 id="client-summary-heading" className="text-lg font-semibold text-navy-950">
              Engagement Overview &amp; Milestone Progress
            </h2>
            <p className="text-sm text-ink-muted">
              Client-approved summary of your selected organization and project progress.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <Button variant="primary" size="sm" asChild>
              <Link to="/client/billing?tab=invoices">
                <Banknote className="h-4 w-4" aria-hidden="true" />
                <span>Add Payment</span>
              </Link>
            </Button>
            {data?.summary?.unreadNotificationsCount > 0 ? (
              <Button variant="outline" size="sm" asChild>
                <Link to="/client/notifications">
                  <Bell className="h-4 w-4" aria-hidden="true" />
                  <span>{data.summary.unreadNotificationsCount} unread updates</span>
                </Link>
              </Button>
            ) : null}
          </div>
        </div>

        {isOverviewLoading ? (
          <ClientDashboardSkeleton />
        ) : dashboardQuery.isError ? (
          <ErrorState
            title={
              isContractPending
                ? 'Client Dashboard API Contract Pending'
                : 'Unable to load client engagement summary'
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
                        <span className="inline-flex h-8 w-8 items-center justify-center rounded-md bg-brand-teal/15 text-teal-900">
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

            {!selectedProject ? (
              <EmptyState
                title="No projects available for this organization"
                description="No client-visible projects are currently assigned to the selected organization."
              />
            ) : (
              <>
                <Card>
                  <CardHeader className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                    <div className="space-y-1.5">
                      <div className="flex flex-wrap items-center gap-2">
                        {selectedProject.code ? (
                          <Badge variant="info" icon={FolderKanban}>
                            {selectedProject.code}
                          </Badge>
                        ) : null}
                        <Badge variant={getProjectStatusMeta(selectedProject.status).variant}>
                          {getProjectStatusMeta(selectedProject.status).label}
                        </Badge>
                        <Badge variant="neutral">{selectedProject.organizationName}</Badge>
                      </div>
                      <CardTitle className="text-xl">{selectedProject.name}</CardTitle>
                      <CardDescription>
                        {selectedProject.summary || 'Client-visible engagement overview.'}
                      </CardDescription>
                    </div>

                    <div className="flex flex-wrap items-center gap-2 sm:shrink-0">
                      <Button variant="primary" size="sm" asChild>
                        <Link to={`/client/projects/${selectedProject.id}`}>
                          <span>Project Details</span>
                          <ArrowRight className="h-4 w-4" aria-hidden="true" />
                        </Link>
                      </Button>
                    </div>
                  </CardHeader>

                  <CardContent className="space-y-4">
                    <div className="grid grid-cols-1 gap-4 rounded-none border border-surface-border bg-surface-canvas/50 p-4 sm:grid-cols-3">
                      <div>
                        <p className="text-xs font-medium text-ink-muted">Target Schedule</p>
                        <p className="mt-1 flex items-center gap-1.5 text-sm font-semibold text-navy-950">
                          <Calendar className="h-4 w-4 text-brand-blue" aria-hidden="true" />
                          <span>
                            {formatProjectDateRange(
                              selectedProject.startDate,
                              selectedProject.targetEndDate
                            )}
                          </span>
                        </p>
                      </div>
                      <div>
                        <p className="text-xs font-medium text-ink-muted">Overall Progress</p>
                        <div className="mt-1 space-y-1.5">
                          <p className="text-sm font-semibold text-navy-950">
                            {typeof selectedProject.progressPercent === 'number'
                              ? `${selectedProject.progressPercent}% complete`
                              : '—'}
                          </p>
                          {typeof selectedProject.progressPercent === 'number' ? (
                            <div
                              role="progressbar"
                              aria-label={`${selectedProject.name} overall progress`}
                              aria-valuemin={0}
                              aria-valuemax={100}
                              aria-valuenow={selectedProject.progressPercent}
                              className="h-2 w-full overflow-hidden rounded-full bg-surface-border"
                            >
                              <div
                                className="h-full rounded-full bg-brand-teal transition-[width]"
                                style={{ width: `${selectedProject.progressPercent}%` }}
                              />
                            </div>
                          ) : null}
                        </div>
                      </div>
                      <div>
                        <p className="text-xs font-medium text-ink-muted">Delivery Contact</p>
                        <p className="mt-1 text-sm font-semibold text-navy-950">
                          {selectedProject.deliveryLead?.name || 'Assigned Delivery Team'}
                        </p>
                        {selectedProject.deliveryLead?.roleTitle ? (
                          <p className="text-xs text-ink-muted">
                            {selectedProject.deliveryLead.roleTitle}
                          </p>
                        ) : null}
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-2 pt-1">
                      <Button variant="outline" size="sm" asChild>
                        <Link to="/client/documents">
                          <FileCheck2 className="h-4 w-4" aria-hidden="true" />
                          <span>Shared Deliverables</span>
                        </Link>
                      </Button>
                      <Button variant="outline" size="sm" asChild>
                        <Link to="/client/approvals">
                          <ClipboardCheck className="h-4 w-4" aria-hidden="true" />
                          <span>Approvals &amp; Feedback</span>
                        </Link>
                      </Button>
                      <Button variant="outline" size="sm" asChild>
                        <Link to="/client/support">
                          <LifeBuoy className="h-4 w-4" aria-hidden="true" />
                          <span>Support Tickets</span>
                        </Link>
                      </Button>
                    </div>
                  </CardContent>
                </Card>

                <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
                  <Card>
                    <CardHeader className="flex flex-row items-center justify-between gap-2">
                      <div>
                        <CardTitle className="text-base">Milestone Progress</CardTitle>
                        <CardDescription>
                          Client-visible milestones for {selectedProject.name}.
                        </CardDescription>
                      </div>
                      <Button variant="outline" size="sm" asChild>
                        <Link to={`/client/projects/${selectedProject.id}`}>View All</Link>
                      </Button>
                    </CardHeader>
                    <CardContent>
                      {milestones.length === 0 ? (
                        <EmptyState
                          title="No milestones published"
                          description="No client-visible milestones have been published for this project yet."
                          className="py-6"
                        />
                      ) : (
                        <ul className="space-y-3">
                          {milestones.map((ms) => {
                            const msMeta = getMilestoneStatusMeta(ms.status);
                            return (
                              <li
                                key={ms.id}
                                className="space-y-2 rounded-none border border-surface-border bg-surface-canvas/50 p-3.5"
                              >
                                <div className="flex flex-wrap items-start justify-between gap-2">
                                  <div className="space-y-0.5">
                                    <p className="text-sm font-semibold text-navy-950">
                                      {ms.title}
                                    </p>
                                    <p className="text-xs text-ink-muted">
                                      Target date: {formatProjectDate(ms.dueDate)}
                                    </p>
                                  </div>
                                  <Badge variant={msMeta.variant}>{msMeta.label}</Badge>
                                </div>
                                {ms.deliverableSummary ? (
                                  <p className="text-xs text-ink-primary">
                                    {ms.deliverableSummary}
                                  </p>
                                ) : null}
                                {typeof ms.progressPercent === 'number' ? (
                                  <div className="flex items-center gap-2">
                                    <div
                                      role="progressbar"
                                      aria-label={`${ms.title} progress`}
                                      aria-valuemin={0}
                                      aria-valuemax={100}
                                      aria-valuenow={ms.progressPercent}
                                      className="h-1.5 flex-1 overflow-hidden rounded-full bg-surface-border"
                                    >
                                      <div
                                        className="h-full rounded-full bg-brand-blue"
                                        style={{ width: `${ms.progressPercent}%` }}
                                      />
                                    </div>
                                    <span className="text-xs font-semibold text-navy-950">
                                      {ms.progressPercent}%
                                    </span>
                                  </div>
                                ) : null}
                              </li>
                            );
                          })}
                        </ul>
                      )}
                    </CardContent>
                  </Card>

                  <Card>
                    <CardHeader className="flex flex-row items-center justify-between gap-2">
                      <div>
                        <CardTitle className="text-base">Recent Shared Deliverables</CardTitle>
                        <CardDescription>
                          Deliverables and documents explicitly shared with your organization.
                        </CardDescription>
                      </div>
                      <Button variant="outline" size="sm" asChild>
                        <Link to="/client/documents">All Deliverables</Link>
                      </Button>
                    </CardHeader>
                    <CardContent>
                      {recentDeliverables.length === 0 ? (
                        <EmptyState
                          title="No shared deliverables yet"
                          description="Shared documents for this engagement will appear here once published."
                          className="py-6"
                        />
                      ) : (
                        <ul className="space-y-3">
                          {recentDeliverables.map((doc) => (
                            <li
                              key={doc.id}
                              className="flex flex-wrap items-center justify-between gap-3 rounded-none border border-surface-border bg-surface-white p-3.5"
                            >
                              <div className="min-w-0 space-y-1">
                                <p className="truncate text-sm font-semibold text-navy-950">
                                  {doc.title}
                                </p>
                                <p className="text-xs text-ink-muted">
                                  {doc.fileName} · Shared {formatProjectDate(doc.sharedAt)}
                                </p>
                              </div>
                              <Badge variant="neutral">
                                {getDocumentCategoryLabel(doc.category)}
                              </Badge>
                            </li>
                          ))}
                        </ul>
                      )}
                    </CardContent>
                  </Card>
                </div>
              </>
            )}
          </div>
        ) : null}
      </section>

      <StructuralSectionGrid
        heading="Client Engagement Modules"
        description="Client-visible module entry points synchronized with Client portal navigation."
        items={moduleItems}
        isLoading={isLoading}
        headingId="client-modules-heading"
        emptyTitle="No Client modules available"
        emptyDescription="Your current account permissions do not include Client portal modules."
      />
    </div>
  );
}
