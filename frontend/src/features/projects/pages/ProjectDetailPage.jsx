import * as React from 'react';
import { Link, useParams } from 'react-router-dom';
import { zodResolver } from '@hookform/resolvers/zod';
import { Controller, useForm } from 'react-hook-form';
import {
  Activity,
  ArrowLeft,
  Building2,
  Calendar,
  Eye,
  FileText,
  Flag,
  FolderKanban,
  Loader2,
  Lock,
  Pencil,
  UserCheck,
  Users,
} from 'lucide-react';
import { Alert } from '@/components/feedback/Alert';
import { EmptyState } from '@/components/feedback/EmptyState';
import { ErrorState } from '@/components/feedback/ErrorState';
import { useToast } from '@/components/feedback/ToastProvider';
import { FormField } from '@/components/forms/FormField';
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
  DialogTrigger,
} from '@/components/ui/Dialog';
import { Input } from '@/components/ui/Input';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/Select';
import { Skeleton } from '@/components/ui/Skeleton';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/Tabs';
import { Textarea } from '@/components/ui/Textarea';
import { DeliverablesList } from '@/features/projects/components/DeliverablesList';
import { MilestoneTimeline } from '@/features/projects/components/MilestoneTimeline';
import {
  PROJECT_STATUSES,
  formatProjectDate,
  formatProjectDateTime,
  getProjectStatusMeta,
  getVisibilityScopeMeta,
} from '@/features/projects/constants/projectVocabulary';
import {
  useProjectActivity,
  useProjectDetail,
  useProjectDocuments,
  useProjectMilestones,
  useUpdateProjectMutation,
} from '@/features/projects/hooks/useProjectQueries';
import { projectSchema } from '@/features/projects/schemas/projectSchemas';
import { useDocumentTitle } from '@/hooks/useDocumentTitle';

function toDateInputValue(isoString) {
  if (!isoString) return '';
  const str = String(isoString);
  return str.length >= 10 ? str.slice(0, 10) : str;
}

/**
 * Admin Project Detail page (`/admin/projects/:id`) with project overview,
 * separated client-visible scope vs internal staff notes, team roster,
 * and Milestones / Activity Feed / Documents & Deliverables tabs.
 */
export function ProjectDetailPage() {
  const { id } = useParams();
  const { toast } = useToast();
  useDocumentTitle('Project Detail');

  const [editOpen, setEditOpen] = React.useState(false);

  const detailQuery = useProjectDetail(id);
  const project = detailQuery.data?.item;
  const capabilities = detailQuery.data?.capabilities || {};

  const milestonesQuery = useProjectMilestones(id, {}, { enabled: Boolean(project) });
  const activityQuery = useProjectActivity(id, {}, { enabled: Boolean(project) });
  const documentsQuery = useProjectDocuments(id, {}, { enabled: Boolean(project) });

  const updateMutation = useUpdateProjectMutation();

  const editForm = useForm({
    resolver: zodResolver(projectSchema),
    defaultValues: {
      name: '',
      code: '',
      clientName: '',
      clientId: '',
      status: 'PLANNING',
      ownerName: '',
      startDate: '',
      targetEndDate: '',
      summary: '',
      internalNotes: '',
      teamMembersText: '',
    },
  });

  React.useEffect(() => {
    if (project) {
      editForm.reset({
        name: project.name || '',
        code: project.code || '',
        clientName: project.clientName || '',
        clientId: project.clientId || '',
        status: project.status || 'PLANNING',
        ownerName: project.ownerName || '',
        startDate: toDateInputValue(project.startDate),
        targetEndDate: toDateInputValue(project.targetEndDate),
        summary: project.summary || '',
        internalNotes: project.internalNotes || '',
        teamMembersText: (project.team || [])
          .map((member) => (member.role ? `${member.name} (${member.role})` : member.name))
          .join(', '),
      });
    }
  }, [project, editForm]);

  const onUpdateProject = async (values) => {
    try {
      await updateMutation.mutateAsync({
        id,
        payload: {
          ...values,
          startDate: values.startDate ? `${values.startDate}T00:00:00Z` : null,
          targetEndDate: values.targetEndDate ? `${values.targetEndDate}T00:00:00Z` : null,
        },
      });
      toast({
        title: 'Project updated',
        description: 'Project delivery metadata and notes saved.',
        variant: 'success',
      });
      setEditOpen(false);
    } catch (err) {
      if (err?.fieldErrors && typeof err.fieldErrors === 'object') {
        for (const [field, message] of Object.entries(err.fieldErrors)) {
          if (message) editForm.setError(field, { type: 'server', message: String(message) });
        }
      }
      toast({
        title: 'Update failed',
        description: err?.message || 'Unable to update project.',
        variant: 'error',
      });
    }
  };

  if (detailQuery.isLoading) {
    return (
      <div className="space-y-6" aria-busy="true" aria-label="Loading project detail">
        <Skeleton className="h-9 w-40" />
        <Skeleton className="h-40 w-full" />
        <div className="grid gap-4 lg:grid-cols-3">
          <Skeleton className="h-36 w-full" />
          <Skeleton className="h-36 w-full" />
          <Skeleton className="h-36 w-full" />
        </div>
      </div>
    );
  }

  if (detailQuery.isError) {
    return (
      <div className="space-y-6">
        <Button variant="outline" size="sm" asChild>
          <Link to="/admin/projects">
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            <span>Back to Projects</span>
          </Link>
        </Button>
        <ErrorState
          title={
            detailQuery.error?.code === 'API_CONTRACT_PENDING'
              ? 'Projects API Contract Pending'
              : 'Unable to load project'
          }
          description={detailQuery.error?.message}
          onRetry={() => detailQuery.refetch()}
        />
      </div>
    );
  }

  const statusMeta = getProjectStatusMeta(project.status);
  const progress = Math.min(100, Math.max(0, Number(project.progressPercent) || 0));
  const team = project.team || [];
  const milestones = milestonesQuery.data?.items || [];
  const activities = activityQuery.data?.items || [];
  const clientVisibleDocs = documentsQuery.data?.clientVisibleItems;
  const internalOnlyDocs = documentsQuery.data?.internalOnlyItems;
  const documents = documentsQuery.data?.items || [];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Button variant="outline" size="sm" asChild>
          <Link to="/admin/projects">
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            <span>Back to Projects</span>
          </Link>
        </Button>

        <Dialog open={editOpen} onOpenChange={setEditOpen}>
          <DialogTrigger asChild>
            <Button variant="outline" size="sm" disabled={!capabilities.canUpdate}>
              <Pencil className="h-4 w-4" aria-hidden="true" />
              <span>Edit Project</span>
            </Button>
          </DialogTrigger>
          <DialogContent className="max-w-xl">
            <DialogHeader>
              <DialogTitle>Edit Project Overview</DialogTitle>
              <DialogDescription>
                Update delivery schedule, status, team roster, and separated visibility notes.
              </DialogDescription>
            </DialogHeader>
            <form
              noValidate
              onSubmit={editForm.handleSubmit(onUpdateProject)}
              className="space-y-4"
            >
              <div className="grid gap-3 sm:grid-cols-2">
                <FormField
                  id="edit-project-name"
                  label="Project Name"
                  required
                  error={editForm.formState.errors.name?.message}
                >
                  <Input {...editForm.register('name')} />
                </FormField>
                <FormField
                  id="edit-project-code"
                  label="Project Code"
                  error={editForm.formState.errors.code?.message}
                >
                  <Input {...editForm.register('code')} />
                </FormField>
                <FormField
                  id="edit-project-client"
                  label="Client Name"
                  required
                  error={editForm.formState.errors.clientName?.message}
                >
                  <Input {...editForm.register('clientName')} />
                </FormField>
                <FormField
                  id="edit-project-owner"
                  label="Project Owner"
                  required
                  error={editForm.formState.errors.ownerName?.message}
                >
                  <Input {...editForm.register('ownerName')} />
                </FormField>
                <FormField
                  id="edit-project-status"
                  label="Status"
                  error={editForm.formState.errors.status?.message}
                >
                  <Controller
                    control={editForm.control}
                    name="status"
                    render={({ field }) => (
                      <Select value={field.value} onValueChange={field.onChange}>
                        <SelectTrigger aria-label="Edit project status">
                          <SelectValue placeholder="Select status" />
                        </SelectTrigger>
                        <SelectContent>
                          {PROJECT_STATUSES.map((status) => (
                            <SelectItem key={status} value={status}>
                              {getProjectStatusMeta(status).label}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    )}
                  />
                </FormField>
                <FormField
                  id="edit-project-team"
                  label="Delivery Team"
                  error={editForm.formState.errors.teamMembersText?.message}
                >
                  <Input {...editForm.register('teamMembersText')} />
                </FormField>
                <FormField
                  id="edit-project-start"
                  label="Start Date"
                  error={editForm.formState.errors.startDate?.message}
                >
                  <Input type="date" {...editForm.register('startDate')} />
                </FormField>
                <FormField
                  id="edit-project-end"
                  label="Target End Date"
                  error={editForm.formState.errors.targetEndDate?.message}
                >
                  <Input type="date" {...editForm.register('targetEndDate')} />
                </FormField>
              </div>

              <FormField
                id="edit-project-summary"
                label="Client-Visible Scope Summary"
                error={editForm.formState.errors.summary?.message}
              >
                <Textarea rows={2} {...editForm.register('summary')} />
              </FormField>

              <FormField
                id="edit-project-internal-notes"
                label="Internal Staff Notes (Never Client-Visible)"
                error={editForm.formState.errors.internalNotes?.message}
              >
                <Textarea rows={2} {...editForm.register('internalNotes')} />
              </FormField>

              <DialogFooter>
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setEditOpen(false)}
                  disabled={updateMutation.isPending}
                >
                  Cancel
                </Button>
                <Button type="submit" variant="primary" disabled={updateMutation.isPending}>
                  {updateMutation.isPending ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                      <span>Saving...</span>
                    </>
                  ) : (
                    <span>Save Changes</span>
                  )}
                </Button>
              </DialogFooter>
            </form>
          </DialogContent>
        </Dialog>
      </div>

      <header className="space-y-4 rounded-none border border-surface-border border-t-2 border-t-navy-950 bg-surface-white p-5">
        <div className="flex flex-wrap items-center gap-2">
          <Badge variant="neutral">
            <FolderKanban className="h-3 w-3" aria-hidden="true" />
            <span>{project.code || project.id}</span>
          </Badge>
          <Badge variant={statusMeta.variant}>{statusMeta.label}</Badge>
        </div>

        <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
          <div className="space-y-2">
            <h1 className="type-page-title">{project.name}</h1>
            <div className="flex flex-wrap items-center gap-x-5 gap-y-1.5 text-sm text-ink-muted">
              <span className="inline-flex items-center gap-1.5">
                <Building2 className="h-4 w-4" aria-hidden="true" />
                {project.clientId ? (
                  <Link
                    to={`/admin/clients/${project.clientId}`}
                    className="font-medium text-brand-blue hover:underline"
                  >
                    {project.clientName}
                  </Link>
                ) : (
                  <span>{project.clientName || 'Client unspecified'}</span>
                )}
              </span>
              <span className="inline-flex items-center gap-1.5">
                <UserCheck className="h-4 w-4" aria-hidden="true" />
                <span>Owner: {project.ownerName || 'Unassigned'}</span>
              </span>
              <span className="inline-flex items-center gap-1.5">
                <Calendar className="h-4 w-4" aria-hidden="true" />
                <span>
                  {formatProjectDate(project.startDate)} —{' '}
                  {formatProjectDate(project.targetEndDate)}
                </span>
              </span>
            </div>
          </div>

          <div className="w-full max-w-xs space-y-1.5">
            <div className="flex items-center justify-between text-xs font-semibold">
              <span className="text-ink-muted">Delivery Progress</span>
              <span className="text-navy-950">{progress}%</span>
            </div>
            <div
              className="h-2 w-full overflow-hidden rounded-full bg-surface-border"
              role="progressbar"
              aria-label="Project delivery progress"
              aria-valuemin={0}
              aria-valuemax={100}
              aria-valuenow={progress}
            >
              <div
                className="h-full rounded-full bg-brand-teal transition-[width]"
                style={{ width: `${progress}%` }}
              />
            </div>
          </div>
        </div>
      </header>

      <section aria-label="Project overview" className="grid gap-4 lg:grid-cols-3">
        <Card className="lg:col-span-1">
          <CardHeader className="pb-2">
            <div className="flex items-center justify-between gap-2">
              <CardTitle className="text-base">Scope Overview</CardTitle>
              <Badge variant="success" icon={Eye}>
                Client-Visible
              </Badge>
            </div>
            <CardDescription>Authorized delivery summary</CardDescription>
          </CardHeader>
          <CardContent>
            <p className="text-sm leading-relaxed text-ink-primary">
              {project.summary || 'No client-visible scope summary recorded yet.'}
            </p>
          </CardContent>
        </Card>

        <Card className="border-navy-800/30 bg-surface-canvas lg:col-span-1">
          <CardHeader className="pb-2">
            <div className="flex items-center justify-between gap-2">
              <CardTitle className="text-base">Internal Delivery Notes</CardTitle>
              <Badge variant="internal" icon={Lock}>
                Internal Only
              </Badge>
            </div>
            <CardDescription>Staff-only delivery &amp; risk context</CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            <Alert variant="warning" title="Internal Boundary">
              <p>Never exposed to client portal views or client API payloads.</p>
            </Alert>
            <p className="text-sm leading-relaxed text-navy-950">
              {project.internalNotes || 'No internal staff notes logged.'}
            </p>
          </CardContent>
        </Card>

        <Card className="lg:col-span-1">
          <CardHeader className="pb-2">
            <div className="flex items-center justify-between gap-2">
              <CardTitle className="text-base">Delivery Team</CardTitle>
              <Badge variant="neutral" icon={Users}>
                {team.length} Members
              </Badge>
            </div>
            <CardDescription>Assigned staff contributors</CardDescription>
          </CardHeader>
          <CardContent>
            {team.length === 0 ? (
              <p className="text-sm text-ink-muted">No team members assigned yet.</p>
            ) : (
              <ul className="space-y-2">
                {team.map((member) => (
                  <li
                    key={member.id || member.name}
                    className="flex items-center justify-between gap-2 rounded-md border border-surface-border bg-surface-canvas/50 px-3 py-2 text-sm"
                  >
                    <span className="font-medium text-navy-950">{member.name}</span>
                    <span className="text-xs text-ink-muted">{member.role || 'Member'}</span>
                  </li>
                ))}
              </ul>
            )}
          </CardContent>
        </Card>
      </section>

      <Tabs defaultValue="milestones">
        <TabsList>
          <TabsTrigger value="milestones">
            <Flag className="mr-1.5 h-3.5 w-3.5" aria-hidden="true" />
            <span>Milestones ({milestones.length})</span>
          </TabsTrigger>
          <TabsTrigger value="activity">
            <Activity className="mr-1.5 h-3.5 w-3.5" aria-hidden="true" />
            <span>Activity Feed ({activities.length})</span>
          </TabsTrigger>
          <TabsTrigger value="documents">
            <FileText className="mr-1.5 h-3.5 w-3.5" aria-hidden="true" />
            <span>Documents &amp; Deliverables ({documents.length})</span>
          </TabsTrigger>
        </TabsList>

        <TabsContent value="milestones">
          <MilestoneTimeline
            projectId={id}
            milestones={milestones}
            isLoading={milestonesQuery.isLoading}
            error={milestonesQuery.error}
            onRetry={() => milestonesQuery.refetch()}
            canManageMilestones={Boolean(capabilities.canManageMilestones)}
          />
        </TabsContent>

        <TabsContent value="activity">
          <Card>
            <CardHeader>
              <CardTitle className="text-base">Project Activity Feed</CardTitle>
              <CardDescription>
                Chronological delivery events separating client-visible updates from internal-only
                engineering activity.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              {activityQuery.isLoading ? (
                <div className="space-y-3" aria-busy="true" aria-label="Loading activity feed">
                  <Skeleton className="h-16 w-full" />
                  <Skeleton className="h-16 w-full" />
                </div>
              ) : activityQuery.isError ? (
                <ErrorState
                  title={
                    activityQuery.error?.code === 'API_CONTRACT_PENDING'
                      ? 'Project Activity API Contract Pending'
                      : 'Unable to load project activity'
                  }
                  description={activityQuery.error?.message}
                  onRetry={() => activityQuery.refetch()}
                />
              ) : activities.length === 0 ? (
                <EmptyState
                  icon={Activity}
                  title="No project activity yet"
                  description="Milestone updates, deliverable publications, and internal delivery events will appear here."
                />
              ) : (
                <ol className="space-y-3">
                  {activities.map((entry) => {
                    const vis = getVisibilityScopeMeta(entry.visibilityScope);
                    const isClientVisible = vis.value === 'CLIENT_VISIBLE';
                    return (
                      <li
                        key={entry.id}
                        className={`rounded-none border p-4 ${
                          isClientVisible
                            ? 'border-surface-border bg-surface-white'
                            : 'border-navy-800/30 bg-surface-canvas'
                        }`}
                      >
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div className="flex flex-wrap items-center gap-2">
                            <Badge variant={vis.badgeVariant} icon={isClientVisible ? Eye : Lock}>
                              {vis.label}
                            </Badge>
                            <h4 className="text-sm font-semibold text-navy-950">{entry.title}</h4>
                          </div>
                          <span className="text-xs text-ink-muted">
                            {formatProjectDateTime(entry.occurredAt)}
                          </span>
                        </div>
                        {entry.summary ? (
                          <p className="mt-2 text-sm text-ink-primary">{entry.summary}</p>
                        ) : null}
                        {entry.internalNotes ? (
                          <div className="mt-2.5 rounded-md border border-navy-800/20 bg-navy-950/5 px-3 py-2 text-xs">
                            <p className="inline-flex items-center gap-1.5 font-semibold text-navy-950">
                              <Lock className="h-3 w-3" aria-hidden="true" />
                              <span>Internal Staff Note (Not Client-Visible)</span>
                            </p>
                            <p className="mt-1 text-ink-muted">{entry.internalNotes}</p>
                          </div>
                        ) : null}
                        <p className="mt-2 text-xs text-ink-muted">
                          Actor: {entry.actorName || 'System'}
                        </p>
                      </li>
                    );
                  })}
                </ol>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="documents">
          <DeliverablesList
            projectId={id}
            documents={documents}
            clientVisibleItems={clientVisibleDocs}
            internalOnlyItems={internalOnlyDocs}
            isLoading={documentsQuery.isLoading}
            error={documentsQuery.error}
            onRetry={() => documentsQuery.refetch()}
            canUploadMetadata={Boolean(documentsQuery.data?.capabilities?.canUploadMetadata)}
            milestones={milestones}
          />
        </TabsContent>
      </Tabs>
    </div>
  );
}
