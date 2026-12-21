import * as React from 'react';
import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';
import {
  Check,
  Loader2,
  Lock,
  Minus,
  Pencil,
  Plus,
  Search,
  ShieldAlert,
  ShieldCheck,
  UserCheck,
  UserX,
  Users,
} from 'lucide-react';
import { Alert } from '@/components/feedback/Alert';
import { ErrorState } from '@/components/feedback/ErrorState';
import { SuperAdminDeleteButton } from '@/components/feedback/SuperAdminDeleteButton';
import { useToast } from '@/components/feedback/ToastProvider';
import { FormField } from '@/components/forms/FormField';
import { Breadcrumbs } from '@/components/navigation/Breadcrumbs';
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
import { Input } from '@/components/ui/Input';
import { Label } from '@/components/ui/Label';
import { Skeleton } from '@/components/ui/Skeleton';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/Tabs';
import { useOptionalAuth } from '@/features/auth/hooks/useAuth';
import {
  useCreateUserMutation,
  useDeleteUserMutation,
  useRolesMatrix,
  useToggleUserStatusMutation,
  useUpdateUserMutation,
  useUsersList,
} from '@/features/settings/hooks/useSettingsQueries';
import {
  PRD_ROLE_DEFINITIONS,
  USER_STATUS_OPTIONS,
  getRoleMeta,
  getUserStatusMeta,
  userFormSchema,
} from '@/features/settings/schemas/settingsSchemas';
import {
  API_CONTRACT_PENDING_CODE,
  BACKEND_AUTHORITY_NOTICE,
  DEFAULT_USERS_PAGE_SIZE,
} from '@/features/settings/services/settingsService';
import { useDocumentTitle } from '@/hooks/useDocumentTitle';
import { ROLES } from '@/lib/constants/roles';
import { formatDate } from '@/lib/utils/formatters';

const selectClassName =
  'flex h-10 w-full rounded-md border border-surface-border bg-surface-white px-3 py-2 text-sm text-ink-primary transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-blue focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50';

const USER_FORM_FIELDS = ['name', 'email', 'role', 'department', 'jobTitle', 'status', 'password'];

function mapServerFieldErrors(error, form, allowedFields) {
  if (!error?.fieldErrors || typeof error.fieldErrors !== 'object') {
    return;
  }
  for (const [field, msg] of Object.entries(error.fieldErrors)) {
    if (allowedFields.includes(field)) {
      form.setError(field, { type: 'server', message: String(msg) });
    }
  }
}

function getPermissionCellBadgeVariant(value) {
  const normalized = String(value || '')
    .trim()
    .toLowerCase();
  if (!normalized || normalized === 'restricted' || normalized === 'none') {
    return 'neutral';
  }
  if (normalized.includes('full')) {
    return 'success';
  }
  return 'info';
}

/**
 * Phase 10 Users, Roles & Permissions Page (`/admin/users`).
 */
export function UsersRolesPage() {
  useDocumentTitle('Users, Roles & Permissions');
  const { toast } = useToast();
  const auth = useOptionalAuth();
  const currentUser = auth?.user || null;
  const deleteUserMutation = useDeleteUserMutation();

  const [activeTab, setActiveTab] = React.useState('users');
  const [search, setSearch] = React.useState('');
  const [roleFilter, setRoleFilter] = React.useState('ALL');
  const [statusFilter, setStatusFilter] = React.useState('ALL');
  const [page, setPage] = React.useState(1);

  const [dialogOpen, setDialogOpen] = React.useState(false);
  const [editingUser, setEditingUser] = React.useState(null);

  const usersQuery = useUsersList({
    search,
    role: roleFilter,
    status: statusFilter,
    page,
    pageSize: DEFAULT_USERS_PAGE_SIZE,
  });

  const rolesQuery = useRolesMatrix();

  const usersData = usersQuery.data;
  const users = usersData?.items || [];
  const pagination = usersData?.pagination || {
    page: 1,
    pageSize: DEFAULT_USERS_PAGE_SIZE,
    totalItems: 0,
    totalPages: 1,
  };
  const userCapabilities = usersData?.capabilities || {
    canCreate: false,
    canEdit: false,
    canToggleStatus: false,
  };

  const isUsersContractPending = usersQuery.error?.code === API_CONTRACT_PENDING_CODE;
  const isRolesContractPending = rolesQuery.error?.code === API_CONTRACT_PENDING_CODE;
  const hasActiveFilters = Boolean(search.trim() || roleFilter !== 'ALL' || statusFilter !== 'ALL');

  const form = useForm({
    resolver: zodResolver(userFormSchema),
    defaultValues: {
      name: '',
      email: '',
      role: ROLES.EMPLOYEE,
      department: '',
      jobTitle: '',
      status: 'INVITED',
      password: '',
    },
  });

  const createMutation = useCreateUserMutation({
    onSuccess: (res) => {
      const codeNotice = res?.item?.employeeCode
        ? ` (Employee ID: ${res.item.employeeCode})`
        : '';
      toast({
        title: 'User account created',
        description: `${res?.item?.name || 'User'} was added with role ${getRoleMeta(res?.item?.role).label}${codeNotice}.`,
        variant: 'success',
      });
      setDialogOpen(false);
      setEditingUser(null);
      form.reset();
    },
    onError: (err) => {
      mapServerFieldErrors(err, form, USER_FORM_FIELDS);
    },
  });

  const updateMutation = useUpdateUserMutation({
    onSuccess: (res) => {
      toast({
        title: 'User updated',
        description: `${res?.item?.name || 'User'} details and role assignment were saved.`,
        variant: 'success',
      });
      setDialogOpen(false);
      setEditingUser(null);
      form.reset();
    },
    onError: (err) => {
      mapServerFieldErrors(err, form, USER_FORM_FIELDS);
    },
  });

  const toggleStatusMutation = useToggleUserStatusMutation({
    onSuccess: (res) => {
      const statusMeta = getUserStatusMeta(res?.item?.status);
      toast({
        title: 'Account status updated',
        description: `${res?.item?.name || 'User'} is now ${statusMeta.label}.`,
        variant: 'success',
      });
    },
    onError: (err) => {
      toast({
        title: 'Unable to update user status',
        description: err?.message || 'Status update failed.',
        variant: 'error',
      });
    },
  });

  const openCreateDialog = () => {
    setEditingUser(null);
    createMutation.reset();
    updateMutation.reset();
    form.reset({
      name: '',
      email: '',
      role: ROLES.EMPLOYEE,
      department: '',
      jobTitle: '',
      status: 'INVITED',
      password: '',
    });
    setDialogOpen(true);
  };

  const openEditDialog = (userRow) => {
    setEditingUser(userRow);
    createMutation.reset();
    updateMutation.reset();
    form.reset({
      name: userRow.name || '',
      email: userRow.email || '',
      role: userRow.role || ROLES.EMPLOYEE,
      department: userRow.department || '',
      jobTitle: userRow.jobTitle || '',
      status: userRow.status || 'ACTIVE',
      password: '',
    });
    setDialogOpen(true);
  };

  const handleSubmitUser = (values) => {
    if (editingUser) {
      updateMutation.mutate({ userId: editingUser.id, payload: values });
    } else {
      createMutation.mutate(values);
    }
  };

  const handleToggleStatus = (userRow) => {
    const nextStatus = userRow.status === 'ACTIVE' ? 'SUSPENDED' : 'ACTIVE';
    toggleStatusMutation.mutate({ userId: userRow.id, status: nextStatus });
  };

  const handleClearFilters = () => {
    setSearch('');
    setRoleFilter('ALL');
    setStatusFilter('ALL');
    setPage(1);
  };

  const isMutatingUser = createMutation.isPending || updateMutation.isPending;
  const activeMutationError = editingUser ? updateMutation.error : createMutation.error;

  const userColumns = [
    {
      key: 'name',
      header: 'User',
      render: (row) => (
        <div className="space-y-0.5">
          <div className="flex flex-wrap items-center gap-1.5">
            <p className="font-semibold text-navy-950">{row.name}</p>
            {row.employeeCode ? (
              <Badge variant="neutral" className="font-mono text-[11px]">
                {row.employeeCode}
              </Badge>
            ) : null}
          </div>
          <p className="text-xs text-ink-muted">{row.email}</p>
        </div>
      ),
    },
    {
      key: 'role',
      header: 'Role',
      render: (row) => {
        const meta = getRoleMeta(row.role);
        return (
          <div className="space-y-0.5">
            <Badge variant="info">{meta.label}</Badge>
            <p className="text-[11px] text-ink-muted">{meta.portal}</p>
          </div>
        );
      },
    },
    {
      key: 'department',
      header: 'Department & Title',
      render: (row) => (
        <div className="space-y-0.5">
          <p className="text-sm text-ink-primary">{row.department || '—'}</p>
          {row.jobTitle ? <p className="text-xs text-ink-muted">{row.jobTitle}</p> : null}
        </div>
      ),
    },
    {
      key: 'status',
      header: 'Status',
      render: (row) => {
        const meta = getUserStatusMeta(row.status);
        return <Badge variant={meta.variant}>{meta.label}</Badge>;
      },
    },
    {
      key: 'lastActiveAt',
      header: 'Last Active',
      render: (row) => (
        <span className="text-xs text-ink-muted">{formatDate(row.lastActiveAt)}</span>
      ),
    },
    {
      key: 'actions',
      header: 'Actions',
      render: (row) => {
        const isSuspendedOrInactive = row.status === 'SUSPENDED' || row.status === 'INACTIVE';
        return (
          <div className="flex flex-wrap items-center gap-2">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => openEditDialog(row)}
              disabled={!userCapabilities.canEdit}
            >
              <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Edit</span>
            </Button>
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={() => handleToggleStatus(row)}
              disabled={!userCapabilities.canToggleStatus || toggleStatusMutation.isPending}
              aria-label={`${isSuspendedOrInactive ? 'Activate' : 'Suspend'} ${row.name}`}
            >
              {isSuspendedOrInactive ? (
                <>
                  <UserCheck className="h-3.5 w-3.5 text-brand-teal" aria-hidden="true" />
                  <span>Activate</span>
                </>
              ) : (
                <>
                  <UserX className="h-3.5 w-3.5 text-red-700" aria-hidden="true" />
                  <span>Suspend</span>
                </>
              )}
            </Button>
            <SuperAdminDeleteButton
              entityLabel="user account"
              itemName={row.name || row.email}
              disabled={currentUser?.id != null && String(currentUser.id) === String(row.id)}
              disabledTitle="You cannot delete your own active SUPER_ADMIN account"
              onConfirm={() => deleteUserMutation.mutateAsync(row.id)}
            />
          </div>
        );
      },
    },
  ];

  const rolesList = rolesQuery.data?.roles || PRD_ROLE_DEFINITIONS;
  const rolesMatrix = rolesQuery.data?.matrix || [];
  const authorityNotice = rolesQuery.data?.authorityNotice || BACKEND_AUTHORITY_NOTICE;

  return (
    <div className="space-y-6">
      <Breadcrumbs items={[{ label: 'Admin', to: '/admin' }, { label: 'Users & Roles' }]} />

      <div className="flex flex-col gap-4 rounded-none border border-surface-border border-t-2 border-t-navy-950 bg-surface-white p-5 sm:flex-row sm:items-center sm:justify-between sm:p-6">
        <div className="space-y-1.5">
          <div className="flex flex-wrap items-center gap-2">
            <Badge variant="internal" icon={ShieldCheck}>
              Administration
            </Badge>
            <Badge variant="info" icon={Users}>
              Users &amp; Access Control
            </Badge>
          </div>
          <h1 className="type-page-title">Users, Roles &amp; Permissions</h1>
          <p className="max-w-2xl text-sm text-ink-muted">
            Manage staff and client user accounts, review role assignments across all 7 platform
            roles, and inspect backend-enforced permission boundaries.
          </p>
        </div>

        <Button
          type="button"
          onClick={openCreateDialog}
          disabled={!userCapabilities.canCreate || isUsersContractPending}
        >
          <Plus className="h-4 w-4" aria-hidden="true" />
          <span>Invite / Create User</span>
        </Button>
      </div>

      <Alert variant="info" title="Backend-Authoritative Role & Permission Enforcement">
        {authorityNotice}
      </Alert>

      <Tabs value={activeTab} onValueChange={setActiveTab}>
        <TabsList aria-label="Users and roles sections">
          <TabsTrigger value="users">User Management</TabsTrigger>
          <TabsTrigger value="roles">Roles &amp; Permissions Matrix</TabsTrigger>
        </TabsList>

        <TabsContent value="users" className="space-y-5">
          {isUsersContractPending ? (
            <ErrorState
              title="Users API Contract Pending"
              description={usersQuery.error.message}
              onRetry={() => usersQuery.refetch()}
              retryLabel="Retry"
            />
          ) : (
            <>
              {usersData?.summary ? (
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
                  <Card>
                    <CardHeader className="pb-2">
                      <CardDescription>Total Users</CardDescription>
                      <CardTitle className="text-2xl">{usersData.summary.totalUsers}</CardTitle>
                    </CardHeader>
                  </Card>
                  <Card>
                    <CardHeader className="pb-2">
                      <CardDescription>Active Accounts</CardDescription>
                      <CardTitle className="text-2xl">{usersData.summary.activeUsers}</CardTitle>
                    </CardHeader>
                  </Card>
                  <Card>
                    <CardHeader className="pb-2">
                      <CardDescription>Pending Invites</CardDescription>
                      <CardTitle className="text-2xl">{usersData.summary.invitedUsers}</CardTitle>
                    </CardHeader>
                  </Card>
                  <Card>
                    <CardHeader className="pb-2">
                      <CardDescription>Suspended</CardDescription>
                      <CardTitle className="text-2xl">{usersData.summary.suspendedUsers}</CardTitle>
                    </CardHeader>
                  </Card>
                </div>
              ) : null}

              <Card>
                <CardContent className="grid grid-cols-1 gap-4 p-4 sm:grid-cols-2 lg:grid-cols-4">
                  <div className="space-y-1.5">
                    <Label htmlFor="users-search">Search Users</Label>
                    <div className="relative">
                      <Search
                        className="pointer-events-none absolute left-3 top-3 h-4 w-4 text-ink-muted"
                        aria-hidden="true"
                      />
                      <Input
                        id="users-search"
                        value={search}
                        onChange={(e) => {
                          setSearch(e.target.value);
                          setPage(1);
                        }}
                        placeholder="Name, email, Employee ID, or department..."
                        className="pl-9"
                      />
                    </div>
                  </div>

                  <div className="space-y-1.5">
                    <Label htmlFor="users-role-filter">Filter by Role</Label>
                    <select
                      id="users-role-filter"
                      value={roleFilter}
                      onChange={(e) => {
                        setRoleFilter(e.target.value);
                        setPage(1);
                      }}
                      className={selectClassName}
                    >
                      <option value="ALL">All Roles</option>
                      {PRD_ROLE_DEFINITIONS.map((role) => (
                        <option key={role.id} value={role.id}>
                          {role.label}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="space-y-1.5">
                    <Label htmlFor="users-status-filter">Filter by Status</Label>
                    <select
                      id="users-status-filter"
                      value={statusFilter}
                      onChange={(e) => {
                        setStatusFilter(e.target.value);
                        setPage(1);
                      }}
                      className={selectClassName}
                    >
                      <option value="ALL">All Statuses</option>
                      {USER_STATUS_OPTIONS.map((item) => (
                        <option key={item.value} value={item.value}>
                          {item.label}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="flex items-end">
                    <Button
                      type="button"
                      variant="outline"
                      onClick={handleClearFilters}
                      disabled={!hasActiveFilters}
                      className="w-full sm:w-auto"
                    >
                      Clear Filters
                    </Button>
                  </div>
                </CardContent>
              </Card>

              <DataTable
                columns={userColumns}
                data={users}
                caption="Platform users directory"
                isLoading={usersQuery.isLoading}
                error={usersQuery.isError ? usersQuery.error : null}
                onRetry={() => usersQuery.refetch()}
                emptyTitle="No matching user accounts"
                emptyDescription={
                  hasActiveFilters
                    ? 'Adjust or clear your search, role, or status filters.'
                    : 'Invite or create a platform user once accounts are provisioned.'
                }
              />

              {users.length > 0 ? (
                <Pagination
                  page={pagination.page}
                  totalPages={pagination.totalPages}
                  onPageChange={(nextPage) => setPage(nextPage)}
                />
              ) : null}
            </>
          )}
        </TabsContent>

        <TabsContent value="roles" className="space-y-5">
          {rolesQuery.isLoading ? (
            <Card>
              <CardContent className="space-y-3 p-6">
                <Skeleton className="h-6 w-56" />
                <Skeleton className="h-40 w-full" />
              </CardContent>
            </Card>
          ) : isRolesContractPending ? (
            <ErrorState
              title="Roles & Permissions API Contract Pending"
              description={rolesQuery.error.message}
              onRetry={() => rolesQuery.refetch()}
              retryLabel="Retry"
            />
          ) : rolesQuery.isError ? (
            <ErrorState
              title="Unable to load roles and permissions"
              description={rolesQuery.error.message}
              onRetry={() => rolesQuery.refetch()}
              retryLabel="Retry"
            />
          ) : (
            <>
              <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
                {rolesList.map((role) => (
                  <Card key={role.id}>
                    <CardHeader className="pb-2">
                      <div className="flex items-center justify-between gap-2">
                        <Badge variant="info">{role.id}</Badge>
                        {typeof role.userCount === 'number' ? (
                          <span className="text-xs font-medium text-ink-muted">
                            {role.userCount} {role.userCount === 1 ? 'user' : 'users'}
                          </span>
                        ) : null}
                      </div>
                      <CardTitle className="pt-1 text-base">{role.label}</CardTitle>
                      <CardDescription>{role.portal}</CardDescription>
                    </CardHeader>
                    <CardContent>
                      <p className="text-xs leading-relaxed text-ink-muted">{role.description}</p>
                    </CardContent>
                  </Card>
                ))}
              </div>

              <Card>
                <CardHeader>
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <CardTitle className="text-base">
                        Module Permission Matrix (Read-Only Policy View)
                      </CardTitle>
                      <CardDescription>
                        Permission policies are governed and enforced by the backend service.
                      </CardDescription>
                    </div>
                    <Badge variant="internal" icon={Lock}>
                      Backend Authoritative
                    </Badge>
                  </div>
                </CardHeader>
                <CardContent>
                  <div className="w-full overflow-x-auto rounded-none border border-surface-border">
                    <table className="w-full min-w-[780px] border-collapse text-left text-xs">
                      <caption className="sr-only">
                        Roles and permissions matrix across all 7 PRD roles
                      </caption>
                      <thead className="border-b border-surface-border bg-surface-canvas text-[11px] font-semibold font-mono text-ink-muted">
                        <tr>
                          <th scope="col" className="px-4 py-3">
                            Domain / Module
                          </th>
                          {rolesList.map((role) => (
                            <th key={role.id} scope="col" className="px-3 py-3 text-center">
                              {role.label}
                            </th>
                          ))}
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-surface-border bg-surface-white">
                        {rolesMatrix.map((row) => (
                          <tr key={row.id || row.module} className="hover:bg-surface-canvas/50">
                            <th
                              scope="row"
                              className="px-4 py-3 text-left font-medium text-navy-950"
                            >
                              <p className="text-sm font-semibold">{row.module}</p>
                              {row.description ? (
                                <p className="mt-0.5 text-xs font-normal text-ink-muted">
                                  {row.description}
                                </p>
                              ) : null}
                            </th>
                            {rolesList.map((role) => {
                              const access = row.roles?.[role.id] || 'Restricted';
                              const variant = getPermissionCellBadgeVariant(access);
                              const isRestricted = variant === 'neutral';
                              return (
                                <td key={role.id} className="px-3 py-3 text-center align-middle">
                                  <Badge variant={variant} icon={isRestricted ? Minus : Check}>
                                    {access}
                                  </Badge>
                                </td>
                              );
                            })}
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </CardContent>
              </Card>
            </>
          )}
        </TabsContent>
      </Tabs>

      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{editingUser ? 'Edit User Account' : 'Invite / Create User'}</DialogTitle>
            <DialogDescription>
              {editingUser
                ? `Update user profile metadata, status, or assigned role.${editingUser.employeeCode ? ` Employee ID: ${editingUser.employeeCode}.` : ''} Backend enforces final authorization.`
                : 'Provision a new staff or client account. Staff roles automatically receive a unique Employee ID for sign-in.'}
            </DialogDescription>
          </DialogHeader>

          {activeMutationError ? (
            <Alert variant="error" title="Unable to save user" icon={ShieldAlert}>
              {activeMutationError.message || 'Please check the highlighted fields and try again.'}
            </Alert>
          ) : null}

          <form onSubmit={form.handleSubmit(handleSubmitUser)} className="space-y-4" noValidate>
            <FormField
              id="user-form-name"
              label="Full Name"
              required
              error={form.formState.errors.name?.message}
            >
              <Input
                {...form.register('name')}
                placeholder="e.g., Priya Nair"
                disabled={isMutatingUser}
              />
            </FormField>

            <FormField
              id="user-form-email"
              label="Email Address"
              required
              error={form.formState.errors.email?.message}
            >
              <Input
                type="email"
                {...form.register('email')}
                placeholder="name@friendship.example"
                disabled={isMutatingUser}
              />
            </FormField>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <FormField
                id="user-form-role"
                label="Assigned Role"
                required
                error={form.formState.errors.role?.message}
              >
                <select
                  {...form.register('role')}
                  className={selectClassName}
                  disabled={isMutatingUser}
                >
                  {PRD_ROLE_DEFINITIONS.map((role) => (
                    <option key={role.id} value={role.id}>
                      {role.label} ({role.id})
                    </option>
                  ))}
                </select>
              </FormField>

              <FormField
                id="user-form-status"
                label="Account Status"
                required
                error={form.formState.errors.status?.message}
              >
                <select
                  {...form.register('status')}
                  className={selectClassName}
                  disabled={isMutatingUser}
                >
                  {USER_STATUS_OPTIONS.map((item) => (
                    <option key={item.value} value={item.value}>
                      {item.label}
                    </option>
                  ))}
                </select>
              </FormField>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <FormField
                id="user-form-department"
                label="Department / Organization"
                error={form.formState.errors.department?.message}
              >
                <Input
                  {...form.register('department')}
                  placeholder="e.g., Delivery"
                  disabled={isMutatingUser}
                />
              </FormField>

              <FormField
                id="user-form-job-title"
                label="Job Title"
                error={form.formState.errors.jobTitle?.message}
              >
                <Input
                  {...form.register('jobTitle')}
                  placeholder="e.g., Delivery Manager"
                  disabled={isMutatingUser}
                />
              </FormField>
            </div>

            <FormField
              id="user-form-password"
              label={editingUser ? 'New Password (optional)' : 'Initial Password (optional)'}
              hint={
                editingUser
                  ? 'Leave blank to keep the current password, or enter at least 8 characters to reset it.'
                  : 'Enter at least 8 characters to set a sign-in password immediately, or leave blank to auto-generate one.'
              }
              error={form.formState.errors.password?.message}
            >
              <Input
                type="password"
                autoComplete="new-password"
                {...form.register('password')}
                placeholder="Minimum 8 characters"
                disabled={isMutatingUser}
              />
            </FormField>

            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                onClick={() => setDialogOpen(false)}
                disabled={isMutatingUser}
              >
                Cancel
              </Button>
              <Button type="submit" disabled={isMutatingUser}>
                {isMutatingUser ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                    <span>Saving...</span>
                  </>
                ) : editingUser ? (
                  <span>Save Changes</span>
                ) : (
                  <span>Create User</span>
                )}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
