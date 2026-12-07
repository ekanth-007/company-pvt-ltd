import { Link } from 'react-router-dom';
import {
  Activity,
  ArrowRight,
  Building2,
  Inbox,
  RefreshCw,
  Target,
  UserCheck,
  Users,
} from 'lucide-react';
import { Alert } from '@/components/feedback/Alert';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/Card';
import { Skeleton } from '@/components/ui/Skeleton';
import { ActivityTimeline } from '@/features/crm/components/ActivityTimeline';
import { CrmSubNav } from '@/features/crm/components/CrmSubNav';
import { CRM_ENUM_CONFIRMATION_NOTE } from '@/features/crm/constants/crmVocabulary';
import { useCrmOverview } from '@/features/crm/hooks/useCrmQueries';
import { useDocumentTitle } from '@/hooks/useDocumentTitle';

const CRM_MODULES = [
  {
    key: 'enquiries',
    title: 'Enquiries',
    description: 'Inbound website and direct business enquiries awaiting triage and assignment.',
    to: '/admin/enquiries',
    icon: Inbox,
    envVar: 'VITE_CRM_ENQUIRIES_ENDPOINT',
  },
  {
    key: 'leads',
    title: 'Leads',
    description: 'Qualified prospects, ownership tracking, scoring, and conversion workflows.',
    to: '/admin/crm/leads',
    icon: UserCheck,
    envVar: 'VITE_CRM_LEADS_ENDPOINT',
  },
  {
    key: 'contacts',
    title: 'Contacts',
    description:
      'Searchable client stakeholder directory linked to organizations and activity logs.',
    to: '/admin/crm/contacts',
    icon: Users,
    envVar: 'VITE_CRM_CONTACTS_ENDPOINT',
  },
  {
    key: 'organizations',
    title: 'Organizations',
    description: 'Company profiles with related contacts, opportunities, and delivery projects.',
    to: '/admin/crm/organizations',
    icon: Building2,
    envVar: 'VITE_CRM_ORGANIZATIONS_ENDPOINT',
  },
  {
    key: 'opportunities',
    title: 'Opportunities & Pipeline',
    description: 'Sales pipeline stages, Kanban/list views, and server-returned deal values.',
    to: '/admin/opportunities',
    icon: Target,
    envVar: 'VITE_CRM_OPPORTUNITIES_ENDPOINT',
  },
  {
    key: 'activities',
    title: 'Activities',
    description: 'Calls, emails, meetings, WhatsApp updates, tasks, and internal CRM notes.',
    to: '/admin/crm/activities',
    icon: Activity,
    envVar: 'VITE_CRM_ACTIVITIES_ENDPOINT',
  },
];

function getModuleStatusBadge(moduleState) {
  if (!moduleState) {
    return <Badge variant="neutral">Pending</Badge>;
  }
  if (moduleState.status === 'ready') {
    return <Badge variant="success">Connected</Badge>;
  }
  if (moduleState.status === 'API_CONTRACT_PENDING') {
    return <Badge variant="warning">API_CONTRACT_PENDING</Badge>;
  }
  if (moduleState.status === 'error') {
    return <Badge variant="danger">Error</Badge>;
  }
  return <Badge variant="neutral">{moduleState.status}</Badge>;
}

export function CrmWorkspacePage() {
  useDocumentTitle('CRM Workspace');
  const overviewQuery = useCrmOverview();
  const data = overviewQuery.data;

  const hasPendingModules =
    data?.modules &&
    Object.values(data.modules).some((mod) => mod?.status === 'API_CONTRACT_PENDING');

  return (
    <div className="space-y-6">
      <header className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div className="space-y-1">
          <div className="flex flex-wrap items-center gap-2">
            <Badge variant="internal">Phase 4 CRM Core</Badge>
          </div>
          <h1 className="type-page-title">CRM Workspace</h1>
          <p className="max-w-3xl text-sm text-ink-muted">
            Manage inbound enquiries, leads, contacts, organizations, opportunities, and sales
            activities across Friendship&apos;s consulting pipeline.
          </p>
        </div>

        <Button
          variant="outline"
          size="sm"
          onClick={() => overviewQuery.refetch()}
          disabled={overviewQuery.isFetching}
        >
          <RefreshCw
            className={`h-4 w-4 ${overviewQuery.isFetching ? 'animate-spin' : ''}`}
            aria-hidden="true"
          />
          <span>Refresh</span>
        </Button>
      </header>

      <CrmSubNav />

      {hasPendingModules ? (
        <Alert
          variant="warning"
          title="API_CONTRACT_PENDING — Backend CRM Endpoints Not Configured"
          action={
            <Button variant="outline" size="sm" onClick={() => overviewQuery.refetch()}>
              Retry
            </Button>
          }
        >
          <p>
            One or more CRM endpoints are unconfigured. Set the corresponding{' '}
            <code>VITE_CRM_*_ENDPOINT</code> variables when the backend contracts are ready. No
            fabricated production metrics are shown.
          </p>
        </Alert>
      ) : null}

      <Alert variant="info" title="Status Vocabulary Notice">
        <p>{CRM_ENUM_CONFIRMATION_NOTE}</p>
      </Alert>

      <section aria-labelledby="crm-modules-heading" className="space-y-4">
        <h2 id="crm-modules-heading" className="type-section-heading">
          CRM Modules
        </h2>

        {overviewQuery.isLoading ? (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
            {CRM_MODULES.map((mod) => (
              <Card key={mod.key}>
                <CardHeader>
                  <Skeleton className="h-5 w-32" />
                  <Skeleton className="h-4 w-full" />
                </CardHeader>
                <CardContent>
                  <Skeleton className="h-8 w-20" />
                </CardContent>
              </Card>
            ))}
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
            {CRM_MODULES.map((mod) => {
              const Icon = mod.icon;
              const moduleState = data?.modules?.[mod.key];
              return (
                <Card key={mod.key} className="flex flex-col justify-between">
                  <CardHeader className="space-y-2">
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <span className="flex h-8 w-8 items-center justify-center rounded-md bg-surface-canvas text-navy-800">
                          <Icon className="h-4 w-4" aria-hidden="true" />
                        </span>
                        <CardTitle className="text-base">{mod.title}</CardTitle>
                      </div>
                      {mod.key === 'opportunities' ? (
                        <Badge variant="neutral">Pipeline</Badge>
                      ) : (
                        getModuleStatusBadge(moduleState)
                      )}
                    </div>
                    <CardDescription>{mod.description}</CardDescription>
                  </CardHeader>
                  <CardContent className="space-y-3">
                    {moduleState?.status === 'ready' && moduleState.count !== null ? (
                      <p className="text-2xl font-bold text-navy-950">{moduleState.count}</p>
                    ) : moduleState?.status === 'API_CONTRACT_PENDING' ? (
                      <p className="text-xs font-medium text-amber-800">
                        Configure <code>{mod.envVar}</code>
                      </p>
                    ) : null}

                    <Button variant="outline" size="sm" asChild>
                      <Link to={mod.to}>
                        <span>Open {mod.title}</span>
                        <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                      </Link>
                    </Button>
                  </CardContent>
                </Card>
              );
            })}
          </div>
        )}
      </section>

      <ActivityTimeline
        title="Recent CRM Activities"
        description="Latest logged calls, emails, meetings, WhatsApp updates, tasks, and notes."
        activities={data?.recentActivities || []}
        isLoading={overviewQuery.isLoading}
        showEntityLink
        emptyTitle="No recent activities available"
        emptyDescription="Recent activities will appear once CRM activities are connected or logged."
      />
    </div>
  );
}
