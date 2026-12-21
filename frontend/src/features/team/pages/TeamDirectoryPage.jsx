import * as React from 'react';
import { Link, useLocation } from 'react-router-dom';
import {
  Briefcase,
  Building2,
  FolderKanban,
  Mail,
  MapPin,
  Pencil,
  Phone,
  Plus,
  Search,
  UserCheck,
  Users,
} from 'lucide-react';
import { Alert } from '@/components/feedback/Alert';
import { ErrorState } from '@/components/feedback/ErrorState';
import { useToast } from '@/components/feedback/ToastProvider';
import { DataTable } from '@/components/tables/DataTable';
import { Pagination } from '@/components/tables/Pagination';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/Card';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/Dialog';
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
import { Textarea } from '@/components/ui/Textarea';
import {
  useAssignableTeamUsers,
  useTeamDirectory,
  useTeamMemberDetail,
  useUpsertTeamMemberMutation,
} from '@/features/team/hooks/useTeamQueries';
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

const INITIAL_EDITOR_STATE = {
  userId: '',
  employeeCode: '',
  designation: '',
  department: '',
  availabilityStatus: 'AVAILABLE',
  location: '',
  workPhone: '',
  managerId: '',
  skillsText: '',
  bio: '',
};

const nativeSelectClassName =
  'flex h-10 w-full rounded-lg border border-surface-border bg-surface-white px-3 py-2 text-sm text-ink-primary transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-blue focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50';

/**
 * Shared Team Directory page usable for both `/employee/team` and `/admin/team`.
 * Displays only backend-authorized colleague/staff directory records and supports
 * search, department & availability filters, pagination, and a member detail drawer.
 */
export function TeamDirectoryPage({ portal }) {
  const location = useLocation();
  const { toast } = useToast();
  const resolvedPortal = portal || (location.pathname.startsWith('/admin') ? 'admin' : 'employee');
  const isAdminPortal = String(resolvedPortal).trim().toLowerCase() === 'admin';

  useDocumentTitle(isAdminPortal ? 'Team Directory (Admin)' : 'Team Directory');

  const [search, setSearch] = React.useState('');
  const [department, setDepartment] = React.useState('ALL');
  const [status, setStatus] = React.useState('ALL');
  const [page, setPage] = React.useState(1);
  const [selectedMemberId, setSelectedMemberId] = React.useState(null);
  const [editorOpen, setEditorOpen] = React.useState(false);
  const [editingMember, setEditingMember] = React.useState(null);
  const [formState, setFormState] = React.useState(INITIAL_EDITOR_STATE);
  const [formError, setFormError] = React.useState('');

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
  const departments = React.useMemo(
    () =>
      Array.from(
        new Set((data?.filters?.departments || []).map((d) => String(d || '').trim()).filter(Boolean))
      ),
    [data]
  );
  const canManageTeam = Boolean(
    isAdminPortal &&
      (data?.capabilities?.canManageTeam || detailQuery.data?.capabilities?.canManageTeam)
  );
  const isContractPending = directoryQuery.error?.code === API_CONTRACT_PENDING_CODE;

  const assignableUsersQuery = useAssignableTeamUsers({
    enabled: canManageTeam && editorOpen,
  });
  const assignableUsers = React.useMemo(
    () => assignableUsersQuery.data || [],
    [assignableUsersQuery.data]
  );

  const upsertMutation = useUpsertTeamMemberMutation({
    onSuccess: (res) => {
      toast({
        title: editingMember ? 'Team profile updated' : 'Team member added',
        description: `${res?.item?.name || 'Team member'} is now listed in the Team Directory.`,
        variant: 'success',
      });
      setEditorOpen(false);
      setEditingMember(null);
      setFormError('');
    },
    onError: (err) => {
      setFormError(err?.message || 'Unable to save team directory profile.');
    },
  });

  const selectedRowFallback = React.useMemo(
    () => members.find((item) => item.id === selectedMemberId) || null,
    [members, selectedMemberId]
  );

  const activeMember = detailQuery.data?.item || selectedRowFallback;

  const projectBasePath = isAdminPortal ? '/admin/projects' : '/employee/projects';

  const openCreateEditor = () => {
    setEditingMember(null);
    setFormError('');
    setFormState(INITIAL_EDITOR_STATE);
    setEditorOpen(true);
  };

  const openEditEditor = (member) => {
    if (!member) return;
    setEditingMember(member);
    setFormError('');
    setFormState({
      userId: member.userId || '',
      employeeCode: member.employeeCode || '',
      designation: member.roleTitle || '',
      department: member.department || '',
      availabilityStatus: member.availabilityStatus || 'AVAILABLE',
      location: member.location || '',
      workPhone: member.phone || '',
      managerId: '',
      skillsText: Array.isArray(member.skills) ? member.skills.join(', ') : '',
      bio: member.bio || '',
    });
    setEditorOpen(true);
  };

  const handleSelectUser = (nextUserId) => {
    const matched = assignableUsers.find((u) => u.id === nextUserId);
    setFormState((prev) => ({
      ...prev,
      userId: nextUserId,
      designation: prev.designation || matched?.jobTitle || matched?.role || '',
      department: prev.department || matched?.department || 'General',
    }));
  };

  const handleSubmitProfile = (event) => {
    event.preventDefault();
    setFormError('');
    const numericUserId = Number(formState.userId);
    if (!numericUserId) {
      setFormError('Please select a staff member account.');
      return;
    }
    if (!formState.designation.trim() || !formState.department.trim()) {
      setFormError('Designation and department are required.');
      return;
    }

    const skills = formState.skillsText
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);

    upsertMutation.mutate({
      userId: numericUserId,
      employeeCode: formState.employeeCode.trim() || undefined,
      designation: formState.designation.trim(),
      department: formState.department.trim(),
      availabilityStatus: formState.availabilityStatus || 'AVAILABLE',
      location: formState.location.trim() || null,
      workPhone: formState.workPhone.trim() || null,
      managerId: formState.managerId ? Number(formState.managerId) : null,
      skills,
      bio: formState.bio.trim() || null,
    });
  };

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

        <div className="flex flex-wrap items-center gap-2">
          {canManageTeam ? (
            <Button type="button" size="sm" onClick={openCreateEditor}>
              <Plus className="mr-1.5 h-4 w-4" aria-hidden="true" />
              <span>Add / Update Member</span>
            </Button>
          ) : null}
          <Button variant="outline" size="sm" asChild>
            <Link to={isAdminPortal ? '/admin' : '/employee'}>Back to Dashboard</Link>
          </Button>
        </div>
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
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <Badge variant={getAvailabilityMeta(activeMember.availabilityStatus).variant}>
                      {getAvailabilityMeta(activeMember.availabilityStatus).label}
                    </Badge>
                    {activeMember.employeeCode ? (
                      <Badge variant="neutral">ID: {activeMember.employeeCode}</Badge>
                    ) : null}
                  </div>
                  {canManageTeam && activeMember.userId ? (
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => openEditEditor(activeMember)}
                    >
                      <Pencil className="mr-1.5 h-3.5 w-3.5" aria-hidden="true" />
                      <span>Edit Profile</span>
                    </Button>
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

      <Dialog open={editorOpen} onOpenChange={setEditorOpen}>
        <DialogContent className="max-w-xl">
          <DialogHeader>
            <DialogTitle>
              {editingMember ? `Edit Team Profile: ${editingMember.name}` : 'Add / Update Team Member'}
            </DialogTitle>
            <DialogDescription>
              Configure an internal staff member&apos;s Team Directory profile, department, and
              availability status.
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleSubmitProfile} className="space-y-4">
            {formError ? <Alert variant="error" title={formError} /> : null}

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="space-y-1.5 sm:col-span-2">
                <Label htmlFor="team-editor-user">Staff Member</Label>
                {editingMember ? (
                  <Input
                    id="team-editor-user"
                    value={`${editingMember.name} (${editingMember.email || editingMember.employeeCode})`}
                    disabled
                  />
                ) : (
                  <select
                    id="team-editor-user"
                    value={formState.userId}
                    onChange={(e) => handleSelectUser(e.target.value)}
                    className={nativeSelectClassName}
                    required
                  >
                    <option value="">
                      {assignableUsersQuery.isLoading
                        ? 'Loading staff accounts...'
                        : 'Select a staff account'}
                    </option>
                    {assignableUsers.map((u) => (
                      <option key={u.id} value={u.id}>
                        {u.name} ({u.email}) — {u.role}
                      </option>
                    ))}
                  </select>
                )}
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="team-editor-code">Employee Code</Label>
                <Input
                  id="team-editor-code"
                  placeholder="Auto-generated if blank"
                  value={formState.employeeCode}
                  onChange={(e) =>
                    setFormState((prev) => ({ ...prev, employeeCode: e.target.value }))
                  }
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="team-editor-availability">Availability Status</Label>
                <select
                  id="team-editor-availability"
                  value={formState.availabilityStatus}
                  onChange={(e) =>
                    setFormState((prev) => ({ ...prev, availabilityStatus: e.target.value }))
                  }
                  className={nativeSelectClassName}
                >
                  {Object.entries(AVAILABILITY_META).map(([key, meta]) => (
                    <option key={key} value={key}>
                      {meta.label}
                    </option>
                  ))}
                </select>
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="team-editor-designation">Designation / Role Title</Label>
                <Input
                  id="team-editor-designation"
                  placeholder="e.g. Senior Full Stack Engineer"
                  value={formState.designation}
                  onChange={(e) =>
                    setFormState((prev) => ({ ...prev, designation: e.target.value }))
                  }
                  required
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="team-editor-department">Department</Label>
                <Input
                  id="team-editor-department"
                  placeholder="e.g. Engineering"
                  value={formState.department}
                  onChange={(e) =>
                    setFormState((prev) => ({ ...prev, department: e.target.value }))
                  }
                  required
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="team-editor-location">Work Location</Label>
                <Input
                  id="team-editor-location"
                  placeholder="e.g. Pune / Remote"
                  value={formState.location}
                  onChange={(e) => setFormState((prev) => ({ ...prev, location: e.target.value }))}
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="team-editor-phone">Work Phone</Label>
                <Input
                  id="team-editor-phone"
                  placeholder="+91-98000-00000"
                  value={formState.workPhone}
                  onChange={(e) =>
                    setFormState((prev) => ({ ...prev, workPhone: e.target.value }))
                  }
                />
              </div>

              <div className="space-y-1.5 sm:col-span-2">
                <Label htmlFor="team-editor-manager">Reporting Manager (Optional)</Label>
                <select
                  id="team-editor-manager"
                  value={formState.managerId}
                  onChange={(e) =>
                    setFormState((prev) => ({ ...prev, managerId: e.target.value }))
                  }
                  className={nativeSelectClassName}
                >
                  <option value="">Keep current / Unassigned</option>
                  {assignableUsers
                    .filter((u) => u.id !== String(formState.userId))
                    .map((u) => (
                      <option key={u.id} value={u.id}>
                        {u.name} ({u.role})
                      </option>
                    ))}
                </select>
              </div>

              <div className="space-y-1.5 sm:col-span-2">
                <Label htmlFor="team-editor-skills">Skills (Comma-separated)</Label>
                <Input
                  id="team-editor-skills"
                  placeholder="Java, Spring Boot, React"
                  value={formState.skillsText}
                  onChange={(e) =>
                    setFormState((prev) => ({ ...prev, skillsText: e.target.value }))
                  }
                />
              </div>

              <div className="space-y-1.5 sm:col-span-2">
                <Label htmlFor="team-editor-bio">Bio / Notes</Label>
                <Textarea
                  id="team-editor-bio"
                  rows={3}
                  placeholder="Short role summary and responsibilities..."
                  value={formState.bio}
                  onChange={(e) => setFormState((prev) => ({ ...prev, bio: e.target.value }))}
                />
              </div>
            </div>

            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                onClick={() => setEditorOpen(false)}
                disabled={upsertMutation.isPending}
              >
                Cancel
              </Button>
              <Button type="submit" disabled={upsertMutation.isPending}>
                {upsertMutation.isPending ? 'Saving...' : 'Save Team Profile'}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
