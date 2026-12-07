import * as React from 'react';
import { Link, useLocation } from 'react-router-dom';
import {
  Briefcase,
  Building2,
  FolderKanban,
  Mail,
  MapPin,
  Phone,
  Search,
  UserCheck,
  Users,
} from 'lucide-react';
import { ErrorState } from '@/components/feedback/ErrorState';
import { DataTable } from '@/components/tables/DataTable';
import { Pagination } from '@/components/tables/Pagination';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/Card';
import {
  Drawer,
  DrawerContent,
  DrawerDescription,
  DrawerHeader,
  DrawerTitle,
} from '@/components/ui/Drawer';
import { Input } from '@/components/ui/Input';
import { Label } from '@/components/ui/Label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/Select';
import { Skeleton } from '@/components/ui/Skeleton';
import { useTeamDirectory, useTeamMemberDetail } from '@/features/team/hooks/useTeamQueries';
import {
  API_CONTRACT_PENDING_CODE,
  DEFAULT_TEAM_PAGE_SIZE,
} from '@/features/team/services/teamService';
import { useDocumentTitle } from '@/hooks/useDocumentTitle';

const AVAILABILITY_META = Object.freeze({
  AVAILABLE: { label: 'Available', variant: 'success' },
  IN_MEETING: { label: 'In Meeting', variant: 'info' },
  FOCUS_MODE: { label: 'Focus Mode', variant: 'accent' },
  OUT_OF_OFFICE: { label: 'Out of Office', variant: 'warning' },
});

function getAvailabilityMeta(status) {
  const key = String(status || 'AVAILABLE')
    .trim()
    .toUpperCase();
  return AVAILABILITY_META[key] || { label: key || 'Available', variant: 'neutral' };
}

/**
 * Shared Team Directory page usable for both `/employee/team` and `/admin/team`.
 * Displays only backend-authorized colleague/staff directory records and supports
 * search, department & availability filters, pagination, and a member detail drawer.
 */
export function TeamDirectoryPage({ portal }) {
  const location = useLocation();
  const resolvedPortal = portal || (location.pathname.startsWith('/admin') ? 'admin' : 'employee');
  const isAdminPortal = String(resolvedPortal).trim().toLowerCase() === 'admin';

  useDocumentTitle(isAdminPortal ? 'Team Directory (Admin)' : 'Team Directory');

  const [search, setSearch] = React.useState('');
  const [department, setDepartment] = React.useState('ALL');
  const [status, setStatus] = React.useState('ALL');
  const [page, setPage] = React.useState(1);
  const [selectedMemberId, setSelectedMemberId] = React.useState(null);

  const directoryQuery = useTeamDirectory({
    search,
    department,
    status,
    page,
    pageSize: DEFAULT_TEAM_PAGE_SIZE,
  });

  const detailQuery = useTeamMemberDetail(selectedMemberId, {
    enabled: Boolean(selectedMemberId),
  });

  const data = directoryQuery.data;
  const members = React.useMemo(() => data?.items || [], [data]);
  const pagination = data?.pagination || {
    page: 1,
    pageSize: DEFAULT_TEAM_PAGE_SIZE,
    totalItems: 0,
    totalPages: 1,
  };
  const departments = data?.filters?.departments || [];
  const isContractPending = directoryQuery.error?.code === API_CONTRACT_PENDING_CODE;

  const selectedRowFallback = React.useMemo(
    () => members.find((item) => item.id === selectedMemberId) || null,
    [members, selectedMemberId]
  );

  const activeMember = detailQuery.data?.item || selectedRowFallback;

  const projectBasePath = isAdminPortal ? '/admin/projects' : '/employee/projects';

  const handleResetFilters = () => {
    setSearch('');
    setDepartment('ALL');
    setStatus('ALL');
    setPage(1);
  };

  const columns = [
    {
      key: 'name',
      header: 'Team Member',
      render: (row) => (
        <div className="space-y-0.5">
          <button
            type="button"
            onClick={() => setSelectedMemberId(row.id)}
            className="text-left font-semibold text-brand-blue hover:text-navy-800 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-blue focus-visible:ring-offset-2"
          >
            {row.name}
          </button>
          <p className="text-xs text-ink-muted">
            {row.roleTitle}
            {row.employeeCode ? ` · ${row.employeeCode}` : ''}
          </p>
        </div>
      ),
    },
    {
      key: 'department',
      header: 'Department',
      render: (row) => <span className="text-sm text-ink-primary">{row.department}</span>,
    },
    {
      key: 'availabilityStatus',
      header: 'Availability',
      render: (row) => {
        const meta = getAvailabilityMeta(row.availabilityStatus);
        return <Badge variant={meta.variant}>{meta.label}</Badge>;
      },
    },
    {
      key: 'location',
      header: 'Location',
      render: (row) => <span className="text-xs text-ink-muted">{row.location || '—'}</span>,
    },
    {
      key: 'actions',
      header: 'Details',
      render: (row) => (
        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={() => setSelectedMemberId(row.id)}
        >
          View profile
        </Button>
      ),
    },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 rounded-none border border-surface-border border-t-2 border-t-navy-950 bg-surface-white p-5 sm:flex-row sm:items-center sm:justify-between sm:p-6">
        <div className="space-y-1.5">
          <div className="flex flex-wrap items-center gap-2">
            <Badge variant={isAdminPortal ? 'internal' : 'info'} icon={Users}>
              {isAdminPortal ? 'Admin Workspace' : 'Employee Workspace'}
            </Badge>
            <Badge variant="neutral">Team Directory</Badge>
          </div>
          <h1 className="type-page-title">Team Directory</h1>
          <p className="max-w-2xl text-sm text-ink-muted">
            Search colleagues, delivery leads, and project team contacts authorized for your
            workspace.
          </p>
        </div>

        <Button variant="outline" size="sm" asChild>
          <Link to={isAdminPortal ? '/admin' : '/employee'}>Back to Dashboard</Link>
        </Button>
      </div>

      <Card>
        <CardHeader className="pb-4">
          <CardTitle className="text-base">Directory Filters</CardTitle>
          <CardDescription>
            Filter colleagues by name, skill, department, or current availability status.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 gap-4 md:grid-cols-4">
            <div className="space-y-1.5 md:col-span-2">
              <Label htmlFor="team-directory-search">Search Team Directory</Label>
              <div className="relative">
                <Search
                  className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-muted"
                  aria-hidden="true"
                />
                <Input
                  id="team-directory-search"
                  type="search"
                  placeholder="Search by name, role, email, or skill..."
                  value={search}
                  onChange={(event) => {
                    setSearch(event.target.value);
                    setPage(1);
                  }}
                  className="pl-9"
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="team-department-filter">Department</Label>
              <Select
                value={department}
                onValueChange={(value) => {
                  setDepartment(value);
                  setPage(1);
                }}
              >
                <SelectTrigger id="team-department-filter" aria-label="Filter by department">
                  <SelectValue placeholder="All departments" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="ALL">All departments</SelectItem>
                  {departments.map((dept) => (
                    <SelectItem key={dept} value={dept}>
                      {dept}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="team-status-filter">Availability</Label>
              <Select
                value={status}
                onValueChange={(value) => {
                  setStatus(value);
                  setPage(1);
                }}
              >
                <SelectTrigger id="team-status-filter" aria-label="Filter by availability">
                  <SelectValue placeholder="All statuses" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="ALL">All statuses</SelectItem>
                  {Object.entries(AVAILABILITY_META).map(([key, meta]) => (
                    <SelectItem key={key} value={key}>
                      {meta.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>

          {search || department !== 'ALL' || status !== 'ALL' ? (
            <div className="mt-4 flex justify-end">
              <Button type="button" variant="ghost" size="sm" onClick={handleResetFilters}>
                Clear filters
              </Button>
            </div>
          ) : null}
        </CardContent>
      </Card>

      {isContractPending ? (
        <ErrorState
          title="Team Directory API Contract Pending"
          description={directoryQuery.error.message}
          onRetry={() => directoryQuery.refetch()}
        />
      ) : (
        <div className="space-y-4">
          <DataTable
            columns={columns}
            data={members}
            caption="Authorized team directory members"
            isLoading={directoryQuery.isLoading}
            error={directoryQuery.error}
            onRetry={() => directoryQuery.refetch()}
            emptyTitle="No matching team members"
            emptyDescription="No colleagues matched your current search or department filters."
          />

          {!directoryQuery.isLoading && !directoryQuery.error && members.length > 0 ? (
            <Pagination
              page={pagination.page}
              totalPages={pagination.totalPages}
              onPageChange={(nextPage) => setPage(nextPage)}
            />
          ) : null}
        </div>
      )}

      <Drawer
        open={Boolean(selectedMemberId)}
        onOpenChange={(open) => {
          if (!open) setSelectedMemberId(null);
        }}
      >
        <DrawerContent side="right" closeLabel="Close member details" className="w-96 max-w-[92vw]">
          <DrawerHeader>
            <DrawerTitle>{activeMember?.name || 'Team Member Details'}</DrawerTitle>
            <DrawerDescription>
              {activeMember
                ? `${activeMember.roleTitle} · ${activeMember.department}`
                : 'Loading colleague details...'}
            </DrawerDescription>
          </DrawerHeader>

          <div className="flex-1 space-y-5 overflow-y-auto p-5 text-sm">
            {detailQuery.isLoading && !activeMember ? (
              <div className="space-y-3" aria-busy="true">
                <Skeleton className="h-5 w-40" />
                <Skeleton className="h-4 w-full" />
                <Skeleton className="h-24 w-full" />
              </div>
            ) : detailQuery.isError && !activeMember ? (
              <ErrorState
                title="Unable to load member details"
                description={detailQuery.error?.message}
                onRetry={() => detailQuery.refetch()}
              />
            ) : activeMember ? (
              <>
                <div className="flex flex-wrap items-center gap-2">
                  <Badge variant={getAvailabilityMeta(activeMember.availabilityStatus).variant}>
                    {getAvailabilityMeta(activeMember.availabilityStatus).label}
                  </Badge>
                  {activeMember.employeeCode ? (
                    <Badge variant="neutral">ID: {activeMember.employeeCode}</Badge>
                  ) : null}
                </div>

                {activeMember.bio ? (
                  <p className="leading-relaxed text-ink-primary">{activeMember.bio}</p>
                ) : null}

                <dl className="space-y-3 rounded-none border border-surface-border bg-surface-canvas/60 p-4">
                  <div className="flex items-start gap-2.5">
                    <Mail className="mt-0.5 h-4 w-4 text-ink-muted" aria-hidden="true" />
                    <div>
                      <dt className="text-xs font-medium text-ink-muted">Work Email</dt>
                      <dd className="font-medium text-navy-950">{activeMember.email || '—'}</dd>
                    </div>
                  </div>
                  <div className="flex items-start gap-2.5">
                    <Phone className="mt-0.5 h-4 w-4 text-ink-muted" aria-hidden="true" />
                    <div>
                      <dt className="text-xs font-medium text-ink-muted">Work Phone</dt>
                      <dd className="font-medium text-navy-950">{activeMember.phone || '—'}</dd>
                    </div>
                  </div>
                  <div className="flex items-start gap-2.5">
                    <Building2 className="mt-0.5 h-4 w-4 text-ink-muted" aria-hidden="true" />
                    <div>
                      <dt className="text-xs font-medium text-ink-muted">Department</dt>
                      <dd className="font-medium text-navy-950">{activeMember.department}</dd>
                    </div>
                  </div>
                  <div className="flex items-start gap-2.5">
                    <MapPin className="mt-0.5 h-4 w-4 text-ink-muted" aria-hidden="true" />
                    <div>
                      <dt className="text-xs font-medium text-ink-muted">Location</dt>
                      <dd className="font-medium text-navy-950">{activeMember.location || '—'}</dd>
                    </div>
                  </div>
                  <div className="flex items-start gap-2.5">
                    <UserCheck className="mt-0.5 h-4 w-4 text-ink-muted" aria-hidden="true" />
                    <div>
                      <dt className="text-xs font-medium text-ink-muted">Reporting To</dt>
                      <dd className="font-medium text-navy-950">
                        {activeMember.reportingTo || '—'}
                      </dd>
                    </div>
                  </div>
                </dl>

                {activeMember.skills?.length > 0 ? (
                  <div className="space-y-2">
                    <h2 className="flex items-center gap-1.5 text-xs font-semibold font-mono text-ink-muted">
                      <Briefcase className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Skills & Focus Areas</span>
                    </h2>
                    <div className="flex flex-wrap gap-1.5">
                      {activeMember.skills.map((skill) => (
                        <Badge key={skill} variant="neutral">
                          {skill}
                        </Badge>
                      ))}
                    </div>
                  </div>
                ) : null}

                {activeMember.assignedProjects?.length > 0 ? (
                  <div className="space-y-2">
                    <h2 className="flex items-center gap-1.5 text-xs font-semibold font-mono text-ink-muted">
                      <FolderKanban className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Assigned Projects</span>
                    </h2>
                    <ul className="space-y-2">
                      {activeMember.assignedProjects.map((project) => (
                        <li key={project.id || project.name}>
                          <Link
                            to={project.id ? `${projectBasePath}/${project.id}` : projectBasePath}
                            className="flex items-center justify-between rounded-md border border-surface-border bg-surface-white px-3 py-2 text-xs font-medium text-navy-950 transition-colors hover:border-brand-blue/40 hover:bg-surface-canvas"
                          >
                            <span>{project.name}</span>
                            {project.code ? (
                              <span className="text-ink-muted">{project.code}</span>
                            ) : null}
                          </Link>
                        </li>
                      ))}
                    </ul>
                  </div>
                ) : null}
              </>
            ) : null}
          </div>
        </DrawerContent>
      </Drawer>
    </div>
  );
}
