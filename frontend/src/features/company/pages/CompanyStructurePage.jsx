import * as React from 'react';
import { Link } from 'react-router-dom';
import {
  Briefcase,
  Building2,
  CalendarClock,
  Check,
  Clock,
  Loader2,
  Pencil,
  Plus,
  RotateCcw,
  Users,
  X,
} from 'lucide-react';
import { Alert } from '@/components/feedback/Alert';
import { ErrorState } from '@/components/feedback/ErrorState';
import { useToast } from '@/components/feedback/ToastProvider';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/Card';
import { Input } from '@/components/ui/Input';
import { Label } from '@/components/ui/Label';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/Tabs';
import { useOptionalAuth } from '@/features/auth/hooks/useAuth';
import {
  useAdminAttendance,
  useAdminLeaveRequests,
  useDecideLeaveMutation,
  useDepartmentMutations,
  useDepartments,
  useDesignationMutations,
  useDesignations,
  useStaffUsersSelection,
  useTeamMutations,
  useTeams,
} from '@/features/company/hooks/useCompanyWorkflow';
import { useDocumentTitle } from '@/hooks/useDocumentTitle';
import { formatDate, formatDateTime } from '@/lib/utils/formatters';

const selectClassName =
  'flex h-10 w-full rounded-md border border-surface-border bg-surface-white px-3 py-2 text-sm text-ink-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-blue focus-visible:ring-offset-2';

function StaffSelectField({ id, label, value, onChange, staffUsers }) {
  return (
    <div className="space-y-1">
      <Label htmlFor={id}>{label}</Label>
      <select id={id} value={value} onChange={onChange} className={selectClassName}>
        <option value="">Unassigned</option>
        {staffUsers.map((u) => (
          <option key={u.id} value={u.id}>
            {u.name || u.fullName || u.email} ({u.role})
          </option>
        ))}
      </select>
    </div>
  );
}

function FormActions({ isEditing, createLabel, saveLabel, isPending, onCancel }) {
  return (
    <div className="flex gap-2">
      <Button type="submit" disabled={isPending} className="flex-1">
        {isEditing ? (
          <>
            <Check className="mr-1.5 h-4 w-4" />
            {saveLabel}
          </>
        ) : (
          <>
            <Plus className="mr-1.5 h-4 w-4" />
            {createLabel}
          </>
        )}
      </Button>
      {isEditing && (
        <Button type="button" variant="outline" onClick={onCancel}>
          Cancel
        </Button>
      )}
    </div>
  );
}

function EntityStatusActions({ active, isPending, onEdit, onDeactivate, onReactivate }) {
  return (
    <div className="flex items-center gap-2">
      <Button size="sm" variant="outline" onClick={onEdit}>
        <Pencil className="mr-1 h-3.5 w-3.5" />
        Edit
      </Button>
      {active ? (
        <Button size="sm" variant="outline" disabled={isPending} onClick={onDeactivate}>
          Deactivate
        </Button>
      ) : (
        <Button size="sm" variant="outline" disabled={isPending} onClick={onReactivate}>
          <RotateCcw className="mr-1 h-3.5 w-3.5" />
          Reactivate
        </Button>
      )}
    </div>
  );
}

function SectionQueryContent({ query, loadingText, errorTitle, emptyText, children }) {
  if (query.isLoading) {
    return (
      <div className="flex items-center gap-2 text-sm text-ink-muted">
        <Loader2 className="h-4 w-4 animate-spin" />
        <span>{loadingText}</span>
      </div>
    );
  }
  if (query.isError) {
    return (
      <ErrorState
        title={errorTitle}
        description={query.error?.message}
        onRetry={() => query.refetch()}
      />
    );
  }
  if ((query.data || []).length === 0) {
    return <p className="text-sm text-ink-muted">{emptyText}</p>;
  }
  return children;
}

export function CompanyStructurePage() {
  useDocumentTitle('Company & Teams');
  const { toast } = useToast();
  const auth = useOptionalAuth();
  const permissions = Array.isArray(auth?.user?.permissions) ? auth.user.permissions : [];
  const role = String(auth?.user?.role || '').toUpperCase();
  const canManageHr =
    !auth?.user ||
    permissions.includes('*') ||
    permissions.includes('users:read') ||
    ['SUPER_ADMIN', 'ADMIN'].includes(role);
  const canManageStructure =
    !auth?.user ||
    permissions.includes('*') ||
    permissions.includes('settings:write') ||
    permissions.includes('departments:write') ||
    ['SUPER_ADMIN', 'ADMIN'].includes(role);
  const canManageTeams =
    !auth?.user ||
    permissions.includes('*') ||
    permissions.includes('teams:write') ||
    permissions.includes('users:write') ||
    ['SUPER_ADMIN', 'ADMIN'].includes(role);

  const [tab, setTab] = React.useState('departments');

  // Departments state
  const [editingDept, setEditingDept] = React.useState(null);
  const [deptName, setDeptName] = React.useState('');
  const [deptCode, setDeptCode] = React.useState('');
  const [deptHeadId, setDeptHeadId] = React.useState('');
  const [deptDesc, setDeptDesc] = React.useState('');

  // Designations state
  const [editingDes, setEditingDes] = React.useState(null);
  const [desName, setDesName] = React.useState('');
  const [desDeptId, setDesDeptId] = React.useState('');
  const [desLevel, setDesLevel] = React.useState('');

  // Teams state
  const [editingTeam, setEditingTeam] = React.useState(null);
  const [teamName, setTeamName] = React.useState('');
  const [teamDeptId, setTeamDeptId] = React.useState('');
  const [teamLeaderId, setTeamLeaderId] = React.useState('');
  const [teamDesc, setTeamDesc] = React.useState('');
  const [teamMemberIds, setTeamMemberIds] = React.useState([]);

  const departmentsQuery = useDepartments();
  const designationsQuery = useDesignations();
  const teamsQuery = useTeams();
  const leaveQuery = useAdminLeaveRequests('ALL', { enabled: canManageHr });
  const attendanceQuery = useAdminAttendance({ enabled: canManageHr });
  const staffQuery = useStaffUsersSelection(canManageStructure || canManageTeams);

  const deptMut = useDepartmentMutations();
  const desMut = useDesignationMutations();
  const teamMut = useTeamMutations();
  const leaveMut = useDecideLeaveMutation();

  const staffUsers = React.useMemo(
    () => (staffQuery.data || []).filter((u) => String(u.role || '').toUpperCase() !== 'CLIENT'),
    [staffQuery.data]
  );

  const activeDepartments = React.useMemo(
    () => (departmentsQuery.data || []).filter((d) => d.active),
    [departmentsQuery.data]
  );

  const runToastAction = async (action, successTitle, errorTitle) => {
    try {
      await action();
      toast({ title: successTitle, variant: 'success' });
      return true;
    } catch (error) {
      toast({ title: errorTitle, description: error?.message, variant: 'error' });
      return false;
    }
  };

  const resetDepartmentForm = () => {
    setEditingDept(null);
    setDeptName('');
    setDeptCode('');
    setDeptHeadId('');
    setDeptDesc('');
  };

  const startEditDepartment = (dept) => {
    setEditingDept(dept);
    setDeptName(dept.name || '');
    setDeptCode(dept.code || '');
    setDeptHeadId(dept.headUserId ? String(dept.headUserId) : '');
    setDeptDesc(dept.description || '');
  };

  const handleSaveDepartment = async (e) => {
    e.preventDefault();
    const payload = {
      name: deptName.trim(),
      code: deptCode.trim().toUpperCase(),
      headUserId: deptHeadId ? Number(deptHeadId) : null,
      description: deptDesc.trim() || null,
      active: editingDept ? editingDept.active : true,
    };
    const ok = await runToastAction(
      () =>
        editingDept
          ? deptMut.update.mutateAsync({ id: editingDept.id, payload })
          : deptMut.create.mutateAsync(payload),
      editingDept ? 'Department updated' : 'Department created',
      editingDept ? 'Failed to update department' : 'Failed to create department'
    );
    if (ok) resetDepartmentForm();
  };

  const resetDesignationForm = () => {
    setEditingDes(null);
    setDesName('');
    setDesDeptId('');
    setDesLevel('');
  };

  const startEditDesignation = (des) => {
    setEditingDes(des);
    setDesName(des.name || '');
    setDesDeptId(des.departmentId ? String(des.departmentId) : '');
    setDesLevel(des.levelLabel || '');
  };

  const handleSaveDesignation = async (e) => {
    e.preventDefault();
    const payload = {
      name: desName.trim(),
      departmentId: desDeptId ? Number(desDeptId) : null,
      levelLabel: desLevel.trim() || null,
      active: editingDes ? editingDes.active : true,
    };
    const ok = await runToastAction(
      () =>
        editingDes
          ? desMut.update.mutateAsync({ id: editingDes.id, payload })
          : desMut.create.mutateAsync(payload),
      editingDes ? 'Designation updated' : 'Designation added',
      editingDes ? 'Failed to update designation' : 'Failed to add designation'
    );
    if (ok) resetDesignationForm();
  };

  const toggleTeamMember = (userId) => {
    const numericId = Number(userId);
    setTeamMemberIds((prev) =>
      prev.includes(numericId) ? prev.filter((id) => id !== numericId) : [...prev, numericId]
    );
  };

  const resetTeamForm = () => {
    setEditingTeam(null);
    setTeamName('');
    setTeamDeptId('');
    setTeamLeaderId('');
    setTeamDesc('');
    setTeamMemberIds([]);
  };

  const startEditTeam = (team) => {
    setEditingTeam(team);
    setTeamName(team.name || '');
    setTeamDeptId(team.departmentId ? String(team.departmentId) : '');
    setTeamLeaderId(team.leaderId ? String(team.leaderId) : '');
    setTeamDesc(team.description || '');
    setTeamMemberIds(
      Array.isArray(team.members) ? team.members.map((m) => Number(m.userId)).filter(Boolean) : []
    );
  };

  const handleSaveTeam = async (e) => {
    e.preventDefault();
    const payload = {
      name: teamName.trim(),
      departmentId: teamDeptId ? Number(teamDeptId) : null,
      leaderId: teamLeaderId ? Number(teamLeaderId) : null,
      description: teamDesc.trim() || null,
      memberUserIds: teamMemberIds,
      active: editingTeam ? editingTeam.active : true,
    };
    const ok = await runToastAction(
      () =>
        editingTeam
          ? teamMut.update.mutateAsync({ id: editingTeam.id, payload })
          : teamMut.create.mutateAsync(payload),
      editingTeam ? 'Team updated' : 'Team created',
      editingTeam ? 'Failed to update team' : 'Failed to create team'
    );
    if (ok) resetTeamForm();
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold text-ink-primary">
            Company Structure, Teams &amp; Workforce
          </h1>
          <p className="mt-1 text-sm text-ink-secondary">
            Manage departments, designations, project teams &amp; workloads, leave approvals, and
            daily attendance.
          </p>
        </div>
        {canManageHr && (
          <Button asChild variant="outline" size="sm">
            <Link to="/admin/attendance">
              <Clock className="mr-1.5 h-4 w-4" aria-hidden="true" />
              <span>Attendance Monitor</span>
            </Link>
          </Button>
        )}
      </div>

      {staffQuery.isError && (canManageStructure || canManageTeams) && (
        <Alert
          variant="warning"
          title="Unable to load staff selection list"
          description={staffQuery.error?.message || 'Staff dropdown options could not be fetched.'}
        />
      )}

      <Tabs value={tab} onValueChange={setTab}>
        <TabsList>
          <TabsTrigger value="departments">
            <Building2 className="mr-1.5 h-4 w-4" />
            Departments
          </TabsTrigger>
          <TabsTrigger value="designations">
            <Briefcase className="mr-1.5 h-4 w-4" />
            Designations
          </TabsTrigger>
          <TabsTrigger value="teams">
            <Users className="mr-1.5 h-4 w-4" />
            Teams &amp; Workloads
          </TabsTrigger>
          {canManageHr && (
            <TabsTrigger value="leave">
              <CalendarClock className="mr-1.5 h-4 w-4" />
              Leave &amp; Attendance
            </TabsTrigger>
          )}
        </TabsList>

        <TabsContent value="departments" className="mt-4 grid gap-6 lg:grid-cols-3">
          {canManageStructure && (
            <Card>
              <CardHeader>
                <CardTitle>{editingDept ? 'Edit Department' : 'Add Department'}</CardTitle>
                <CardDescription>
                  {editingDept
                    ? `Updating ${editingDept.name}`
                    : 'Create a functional company department and assign its lead.'}
                </CardDescription>
              </CardHeader>
              <CardContent>
                <form onSubmit={handleSaveDepartment} className="space-y-3">
                  <div className="space-y-1">
                    <Label htmlFor="dept-name">Name</Label>
                    <Input
                      id="dept-name"
                      value={deptName}
                      onChange={(e) => setDeptName(e.target.value)}
                      required
                      placeholder="Engineering"
                    />
                  </div>
                  <div className="space-y-1">
                    <Label htmlFor="dept-code">Code</Label>
                    <Input
                      id="dept-code"
                      value={deptCode}
                      onChange={(e) => setDeptCode(e.target.value)}
                      required
                      placeholder="ENG"
                    />
                  </div>
                  <StaffSelectField
                    id="dept-head"
                    label="Department Head"
                    value={deptHeadId}
                    onChange={(e) => setDeptHeadId(e.target.value)}
                    staffUsers={staffUsers}
                  />
                  <div className="space-y-1">
                    <Label htmlFor="dept-desc">Description</Label>
                    <Input
                      id="dept-desc"
                      value={deptDesc}
                      onChange={(e) => setDeptDesc(e.target.value)}
                      placeholder="Optional scope description"
                    />
                  </div>
                  <FormActions
                    isEditing={Boolean(editingDept)}
                    createLabel="Create Department"
                    saveLabel="Save Department"
                    isPending={deptMut.create.isPending || deptMut.update.isPending}
                    onCancel={resetDepartmentForm}
                  />
                </form>
              </CardContent>
            </Card>
          )}

          <Card className={canManageStructure ? 'lg:col-span-2' : 'lg:col-span-3'}>
            <CardHeader>
              <CardTitle>Departments ({(departmentsQuery.data || []).length})</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              <SectionQueryContent
                query={departmentsQuery}
                loadingText="Loading departments..."
                errorTitle="Unable to load departments"
                emptyText="No departments created yet. Use the form to add your first department."
              >
                {(departmentsQuery.data || []).map((dept) => (
                  <div
                    key={dept.id}
                    className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-surface-border p-3"
                  >
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-medium text-ink-primary">{dept.name}</span>
                        <Badge variant="neutral" className="font-mono text-xs">
                          {dept.code}
                        </Badge>
                        <Badge variant={dept.active ? 'success' : 'neutral'}>
                          {dept.active ? 'Active' : 'Inactive'}
                        </Badge>
                      </div>
                      <p className="mt-1 text-xs text-ink-secondary">
                        Head: {dept.headUserName || 'Unassigned'}
                        {dept.description ? ` — ${dept.description}` : ''}
                      </p>
                    </div>
                    {canManageStructure && (
                      <EntityStatusActions
                        active={dept.active}
                        isPending={deptMut.deactivate.isPending || deptMut.update.isPending}
                        onEdit={() => startEditDepartment(dept)}
                        onDeactivate={() =>
                          runToastAction(
                            () => deptMut.deactivate.mutateAsync(dept.id),
                            'Department deactivated',
                            'Failed to deactivate department'
                          )
                        }
                        onReactivate={() =>
                          runToastAction(
                            () =>
                              deptMut.update.mutateAsync({
                                id: dept.id,
                                payload: {
                                  name: dept.name,
                                  code: dept.code,
                                  headUserId: dept.headUserId || null,
                                  description: dept.description || null,
                                  active: true,
                                },
                              }),
                            'Department reactivated',
                            'Failed to reactivate department'
                          )
                        }
                      />
                    )}
                  </div>
                ))}
              </SectionQueryContent>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="designations" className="mt-4 grid gap-6 lg:grid-cols-3">
          {canManageStructure && (
            <Card>
              <CardHeader>
                <CardTitle>{editingDes ? 'Edit Designation' : 'Add Designation'}</CardTitle>
                <CardDescription>
                  {editingDes
                    ? `Updating ${editingDes.name}`
                    : 'Define standardized role titles and levels.'}
                </CardDescription>
              </CardHeader>
              <CardContent>
                <form onSubmit={handleSaveDesignation} className="space-y-3">
                  <div className="space-y-1">
                    <Label htmlFor="des-name">Designation Name</Label>
                    <Input
                      id="des-name"
                      value={desName}
                      onChange={(e) => setDesName(e.target.value)}
                      required
                      placeholder="Senior Software Engineer"
                    />
                  </div>
                  <div className="space-y-1">
                    <Label htmlFor="des-dept">Department</Label>
                    <select
                      id="des-dept"
                      value={desDeptId}
                      onChange={(e) => setDesDeptId(e.target.value)}
                      className={selectClassName}
                    >
                      <option value="">All / Company-Wide</option>
                      {activeDepartments.map((d) => (
                        <option key={d.id} value={d.id}>
                          {d.name}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div className="space-y-1">
                    <Label htmlFor="des-level">Level</Label>
                    <Input
                      id="des-level"
                      value={desLevel}
                      onChange={(e) => setDesLevel(e.target.value)}
                      placeholder="L3 / Senior"
                    />
                  </div>
                  <FormActions
                    isEditing={Boolean(editingDes)}
                    createLabel="Add Designation"
                    saveLabel="Save Designation"
                    isPending={desMut.create.isPending || desMut.update.isPending}
                    onCancel={resetDesignationForm}
                  />
                </form>
              </CardContent>
            </Card>
          )}

          <Card className={canManageStructure ? 'lg:col-span-2' : 'lg:col-span-3'}>
            <CardHeader>
              <CardTitle>Designations ({(designationsQuery.data || []).length})</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              <SectionQueryContent
                query={designationsQuery}
                loadingText="Loading designations..."
                errorTitle="Unable to load designations"
                emptyText="No designations created yet. Use the form to add standardized role titles."
              >
                {(designationsQuery.data || []).map((des) => (
                  <div
                    key={des.id}
                    className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-surface-border p-3"
                  >
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-medium text-ink-primary">{des.name}</span>
                        {des.levelLabel && <Badge variant="info">{des.levelLabel}</Badge>}
                        <Badge variant={des.active ? 'success' : 'neutral'}>
                          {des.active ? 'Active' : 'Inactive'}
                        </Badge>
                      </div>
                      <p className="mt-1 text-xs text-ink-secondary">
                        Department: {des.departmentName || 'Company-Wide'}
                      </p>
                    </div>
                    {canManageStructure && (
                      <EntityStatusActions
                        active={des.active}
                        isPending={desMut.deactivate.isPending || desMut.update.isPending}
                        onEdit={() => startEditDesignation(des)}
                        onDeactivate={() =>
                          runToastAction(
                            () => desMut.deactivate.mutateAsync(des.id),
                            'Designation deactivated',
                            'Failed to deactivate designation'
                          )
                        }
                        onReactivate={() =>
                          runToastAction(
                            () =>
                              desMut.update.mutateAsync({
                                id: des.id,
                                payload: {
                                  name: des.name,
                                  departmentId: des.departmentId || null,
                                  levelLabel: des.levelLabel || null,
                                  active: true,
                                },
                              }),
                            'Designation reactivated',
                            'Failed to reactivate designation'
                          )
                        }
                      />
                    )}
                  </div>
                ))}
              </SectionQueryContent>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="teams" className="mt-4 grid gap-6 lg:grid-cols-3">
          {canManageTeams && (
            <Card>
              <CardHeader>
                <CardTitle>{editingTeam ? 'Edit Delivery Team' : 'Create Delivery Team'}</CardTitle>
                <CardDescription>
                  {editingTeam
                    ? `Updating ${editingTeam.name}`
                    : 'Group staff into squads with a designated team leader.'}
                </CardDescription>
              </CardHeader>
              <CardContent>
                <form onSubmit={handleSaveTeam} className="space-y-3">
                  <div className="space-y-1">
                    <Label htmlFor="team-name">Team Name</Label>
                    <Input
                      id="team-name"
                      value={teamName}
                      onChange={(e) => setTeamName(e.target.value)}
                      required
                      placeholder="E-Commerce Delivery Pod"
                    />
                  </div>
                  <div className="space-y-1">
                    <Label htmlFor="team-dept">Department</Label>
                    <select
                      id="team-dept"
                      value={teamDeptId}
                      onChange={(e) => setTeamDeptId(e.target.value)}
                      className={selectClassName}
                    >
                      <option value="">None</option>
                      {activeDepartments.map((d) => (
                        <option key={d.id} value={d.id}>
                          {d.name}
                        </option>
                      ))}
                    </select>
                  </div>
                  <StaffSelectField
                    id="team-leader"
                    label="Team Leader"
                    value={teamLeaderId}
                    onChange={(e) => setTeamLeaderId(e.target.value)}
                    staffUsers={staffUsers}
                  />
                  <div className="space-y-1">
                    <Label htmlFor="team-desc">Description</Label>
                    <Input
                      id="team-desc"
                      value={teamDesc}
                      onChange={(e) => setTeamDesc(e.target.value)}
                      placeholder="Optional squad scope or responsibilities"
                    />
                  </div>
                  <div className="space-y-1" role="group" aria-labelledby="team-members-group-label">
                    <span
                      id="team-members-group-label"
                      className="block text-sm font-medium leading-none text-ink-primary"
                    >
                      Members ({teamMemberIds.length} selected)
                    </span>
                    <div className="max-h-40 space-y-1 overflow-y-auto rounded-md border border-surface-border p-2">
                      {staffQuery.isLoading ? (
                        <p className="text-xs text-ink-muted">Loading staff...</p>
                      ) : staffUsers.length === 0 ? (
                        <p className="text-xs text-ink-muted">No active staff accounts available.</p>
                      ) : (
                        staffUsers.map((u) => (
                          <label key={u.id} className="flex cursor-pointer items-center gap-2 text-xs">
                            <input
                              type="checkbox"
                              checked={teamMemberIds.includes(Number(u.id))}
                              onChange={() => toggleTeamMember(u.id)}
                            />
                            <span>
                              {u.name || u.fullName || u.email} ({u.role})
                            </span>
                          </label>
                        ))
                      )}
                    </div>
                  </div>
                  <FormActions
                    isEditing={Boolean(editingTeam)}
                    createLabel="Create Team"
                    saveLabel="Save Team"
                    isPending={teamMut.create.isPending || teamMut.update.isPending}
                    onCancel={resetTeamForm}
                  />
                </form>
              </CardContent>
            </Card>
          )}

          <Card className={canManageTeams ? 'lg:col-span-2' : 'lg:col-span-3'}>
            <CardHeader>
              <CardTitle>
                Teams &amp; Active Task Workload ({(teamsQuery.data || []).length})
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <SectionQueryContent
                query={teamsQuery}
                loadingText="Loading teams..."
                errorTitle="Unable to load teams"
                emptyText="No delivery teams created yet. Create a team to track squad workloads."
              >
                {(teamsQuery.data || []).map((team) => (
                  <div key={team.id} className="rounded-lg border border-surface-border p-4">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="font-semibold text-ink-primary">{team.name}</span>
                          {team.departmentName && (
                            <Badge variant="neutral">{team.departmentName}</Badge>
                          )}
                          <Badge variant={team.active ? 'success' : 'neutral'}>
                            {team.active ? 'Active' : 'Inactive'}
                          </Badge>
                          <Badge variant="info">{team.activeTaskCount ?? 0} active tasks</Badge>
                        </div>
                        <p className="mt-1 text-xs text-ink-secondary">
                          Leader: {team.leaderName || 'Unassigned'} &bull; Members:{' '}
                          {team.members?.length || 0}
                          {team.description ? ` — ${team.description}` : ''}
                        </p>
                      </div>
                      {canManageTeams && (
                        <EntityStatusActions
                          active={team.active}
                          isPending={teamMut.deactivate.isPending || teamMut.update.isPending}
                          onEdit={() => startEditTeam(team)}
                          onDeactivate={() =>
                            runToastAction(
                              () => teamMut.deactivate.mutateAsync(team.id),
                              'Team deactivated',
                              'Failed to deactivate team'
                            )
                          }
                          onReactivate={() =>
                            runToastAction(
                              () =>
                                teamMut.update.mutateAsync({
                                  id: team.id,
                                  payload: {
                                    name: team.name,
                                    departmentId: team.departmentId || null,
                                    leaderId: team.leaderId || null,
                                    description: team.description || null,
                                    active: true,
                                  },
                                }),
                              'Team reactivated',
                              'Failed to reactivate team'
                            )
                          }
                        />
                      )}
                    </div>
                    {team.members?.length > 0 && (
                      <div className="mt-3 flex flex-wrap gap-2">
                        {team.members.map((m) => (
                          <Badge key={m.userId} variant="neutral" className="text-xs">
                            {m.name || m.fullName} ({m.activeTaskCount ?? 0} open tasks)
                          </Badge>
                        ))}
                      </div>
                    )}
                  </div>
                ))}
              </SectionQueryContent>
            </CardContent>
          </Card>
        </TabsContent>

        {canManageHr && (
          <TabsContent value="leave" className="mt-4 grid gap-6 lg:grid-cols-2">
            <Card>
              <CardHeader>
                <CardTitle>Employee Leave Requests</CardTitle>
                <CardDescription>Approve or reject pending time-off requests.</CardDescription>
              </CardHeader>
              <CardContent className="space-y-3">
                <SectionQueryContent
                  query={leaveQuery}
                  loadingText="Loading leave requests..."
                  errorTitle="Unable to load leave requests"
                  emptyText="No leave requests recorded."
                >
                  {(leaveQuery.data || []).map((lr) => (
                    <div key={lr.id} className="rounded-lg border border-surface-border p-3 text-sm">
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-medium text-ink-primary">{lr.employeeName}</span>
                        <Badge
                          variant={
                            lr.status === 'APPROVED'
                              ? 'success'
                              : lr.status === 'REJECTED'
                                ? 'danger'
                                : 'warning'
                          }
                        >
                          {lr.status}
                        </Badge>
                      </div>
                      <p className="mt-1 text-xs text-ink-secondary">
                        {lr.leaveType} &bull; {formatDate(lr.startDate)} to {formatDate(lr.endDate)}
                      </p>
                      <p className="mt-1 text-xs text-ink-muted">{lr.reason}</p>
                      {lr.status === 'PENDING' && (
                        <div className="mt-2 flex gap-2">
                          <Button
                            size="sm"
                            disabled={leaveMut.isPending}
                            onClick={() =>
                              runToastAction(
                                () =>
                                  leaveMut.mutateAsync({ id: lr.id, payload: { status: 'APPROVED' } }),
                                'Leave request approved',
                                'Failed'
                              )
                            }
                          >
                            <Check className="mr-1 h-3.5 w-3.5" />
                            Approve
                          </Button>
                          <Button
                            size="sm"
                            variant="outline"
                            disabled={leaveMut.isPending}
                            onClick={() =>
                              runToastAction(
                                () =>
                                  leaveMut.mutateAsync({ id: lr.id, payload: { status: 'REJECTED' } }),
                                'Leave request rejected',
                                'Failed'
                              )
                            }
                          >
                            <X className="mr-1 h-3.5 w-3.5" />
                            Reject
                          </Button>
                        </div>
                      )}
                    </div>
                  ))}
                </SectionQueryContent>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Recent Attendance Log</CardTitle>
                <CardDescription>Daily check-in and check-out history across staff.</CardDescription>
              </CardHeader>
              <CardContent className="space-y-2">
                <SectionQueryContent
                  query={attendanceQuery}
                  loadingText="Loading attendance log..."
                  errorTitle="Unable to load attendance log"
                  emptyText="No attendance check-ins recorded yet."
                >
                  {(attendanceQuery.data || []).slice(0, 20).map((att) => (
                    <div
                      key={att.id}
                      className="flex items-center justify-between rounded border border-surface-border px-3 py-2 text-xs"
                    >
                      <div>
                        <span className="font-medium text-ink-primary">{att.employeeName}</span>
                        <span className="ml-2 text-ink-muted">{formatDate(att.workDate)}</span>
                      </div>
                      <div className="text-right text-ink-secondary">
                        <Badge variant="neutral" className="mr-2">
                          {att.status}
                        </Badge>
                        {att.checkInAt ? formatDateTime(att.checkInAt) : '—'}
                      </div>
                    </div>
                  ))}
                </SectionQueryContent>
              </CardContent>
            </Card>
          </TabsContent>
        )}
      </Tabs>
    </div>
  );
}
