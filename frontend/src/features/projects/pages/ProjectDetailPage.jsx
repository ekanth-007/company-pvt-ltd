import * as React from 'react';
import { Link, useParams } from 'react-router-dom';
import { zodResolver } from '@hookform/resolvers/zod';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { Controller, useForm } from 'react-hook-form';
import {
  Activity,
  ArrowLeft,
  Banknote,
  Building2,
  Calendar,
  Eye,
  FileCheck2,
  FileText,
  Flag,
  FolderKanban,
  Loader2,
  Lock,
  Pencil,
  UserCheck,
  Users,
} from 'lucide-react';
import { http } from '@/services/api/http';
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
  formatProjectCurrency,
  formatProjectDate,
  formatProjectDateTime,
  getProjectStatusMeta,
  getVisibilityScopeMeta,
} from '@/features/projects/constants/projectVocabulary';
import {
  useCompleteProjectMutation,
  useProjectStatusHistory,
} from '@/features/company/hooks/useCompanyWorkflow';
import { ProjectCollaborationTabPanel } from '@/features/company/components/ProjectCollaborationTabPanel';
import { AuthContext } from '@/features/auth/providers/AuthProvider';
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
  const auth = React.useContext(AuthContext);
  const user = auth?.user ?? null;
  const isCompanyAdmin = ['SUPER_ADMIN', 'ADMIN'].includes(String(user?.role || '').toUpperCase());
  useDocumentTitle('Project Detail');

  const [editOpen, setEditOpen] = React.useState(false);
  const [approvalOpen, setApprovalOpen] = React.useState(false);
  const [approvalTitle, setApprovalTitle] = React.useState('');
  const [approvalMilestoneId, setApprovalMilestoneId] = React.useState('');
  const [approvalSummary, setApprovalSummary] = React.useState('');
  const [approvalDeliverables, setApprovalDeliverables] = React.useState('');
  const [approvalDueDate, setApprovalDueDate] = React.useState('');
  const [paymentRequestOpen, setPaymentRequestOpen] = React.useState(false);
  const [paymentRequestNote, setPaymentRequestNote] = React.useState('');
  const [paymentRequestIssueInvoice, setPaymentRequestIssueInvoice] = React.useState(false);
  const qc = useQueryClient();

  const detailQuery = useProjectDetail(id);
  const project = detailQuery.data?.item;
  const capabilities = detailQuery.data?.capabilities || {};

  const milestonesQuery = useProjectMilestones(id, {}, { enabled: Boolean(project) });
  const activityQuery = useProjectActivity(id, {}, { enabled: Boolean(project) });
  const documentsQuery = useProjectDocuments(id, {}, { enabled: Boolean(project) });
  const statusHistoryQuery = useProjectStatusHistory(project ? id : null);

  const updateMutation = useUpdateProjectMutation();
  const completeProjectMutation = useCompleteProjectMutation(id);
  const requestPaymentMutation = useMutation({
    mutationFn: async (payload) => {
      const { data } = await http.post(`/projects/${id}/request-payment`, payload);
      return data;
    },
    onSuccess: (res) => {
      qc.invalidateQueries({ queryKey: ['project', id] });
      qc.invalidateQueries({ queryKey: ['project-activity', id] });
      qc.invalidateQueries({ queryKey: ['client-notifications'] });
      qc.invalidateQueries({ queryKey: ['client-invoices'] });
      qc.invalidateQueries({ queryKey: ['billing-invoices'] });
      toast({
        title: 'Remaining payment request sent',
        description: res?.invoiceNumber
          ? `Client notified and invoice ${res.invoiceNumber} issued.`
          : 'Client has been notified about the remaining balance in their portal.',
        variant: 'success',
      });
      setPaymentRequestOpen(false);
      setPaymentRequestNote('');
      setPaymentRequestIssueInvoice(false);
    },
    onError: (err) => {
      toast({
        title: 'Unable to send payment request',
        description: err?.message || 'Check remaining balance and permissions.',
        variant: 'error',
      });
    },
  });
  const createApprovalMutation = useMutation({
    mutationFn: async (payload) => {
      const { data } = await http.post('/approvals', payload);
      return data;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['client-approvals'] });
      qc.invalidateQueries({ queryKey: ['project-activity'] });
      qc.invalidateQueries({ queryKey: ['client-notifications'] });
    },
  });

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
      budgetAmount: '',
      currency: 'INR',
      requirementsText: '',
    },
  });

  React.useEffect(() => {
    if (project) {
      editForm.reset({
        name: project.name || '',
        code: project.code || '',
        clientName: project.clientName || '',
        clientId: project.clientId != null ? String(project.clientId) : '',
        status: project.status || 'PLANNING',
        ownerName: project.ownerName || '',
        startDate: toDateInputValue(project.startDate),
        targetEndDate: toDateInputValue(project.targetEndDate),
        summary: project.summary || '',
        internalNotes: project.internalNotes || '',
        budgetAmount: project.budgetAmount != null ? String(project.budgetAmount) : '',
        currency: project.currency || 'INR',
        requirementsText: project.requirementsText || '',
        teamMembersText: (project.team || [])
          .map((member) => (member.role ? `${member.name} (${member.role})` : member.name))
          .join(', '),
      });
    }
  }, [project, editForm]);

  const onUpdateProject = async (values) => {
    try {
      const numericBudget =
        values.budgetAmount !== '' && values.budgetAmount !== null && values.budgetAmount !== undefined
          ? Number(values.budgetAmount)
          : null;
      await updateMutation.mutateAsync({
        id,
        payload: {
          ...values,
          budgetAmount: Number.isFinite(numericBudget) ? numericBudget : null,
          currency: values.currency || 'INR',
          startDate: values.startDate || null,
          targetEndDate: values.targetEndDate || null,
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

        <div className="flex flex-wrap items-center gap-2">
          {isCompanyAdmin && project?.status !== 'COMPLETED' && (
            <Button
              variant="primary"
              size="sm"
              disabled={completeProjectMutation.isPending}
              onClick={async () => {
                try {
                  await completeProjectMutation.mutateAsync('Verified completion via Admin Project Portal.');
                  toast({
                    title: 'Project verified & completed',
                    description: `${project.name} is now marked COMPLETED.`,
                    variant: 'success',
                  });
                } catch (err) {
                  toast({
                    title: 'Unable to complete project',
                    description: err?.message || 'Verification failed.',
                    variant: 'error',
                  });
                }
              }}
            >
              {completeProjectMutation.isPending && <Loader2 className="mr-1.5 h-3.5 w-3.5 animate-spin" />}
              <span>Verify &amp; Complete Project</span>
            </Button>
          )}
          {(capabilities.canUpdate || capabilities.canManageMilestones) && (
            <Dialog open={approvalOpen} onOpenChange={setApprovalOpen}>
              <DialogTrigger asChild>
                <Button variant="outline" size="sm">
                  <FileCheck2 className="h-4 w-4" aria-hidden="true" />
                  <span>Request Client Sign-Off</span>
                </Button>
              </DialogTrigger>
              <DialogContent className="max-w-lg">
                <DialogHeader>
                  <DialogTitle>Request Client Deliverable Sign-Off</DialogTitle>
                  <DialogDescription>
                    Send an approval request to {project.clientName} inside the Client Portal.
                  </DialogDescription>
                </DialogHeader>
                <form
                  onSubmit={async (e) => {
                    e.preventDefault();
                    if (!approvalTitle.trim()) return;
                    try {
                      await createApprovalMutation.mutateAsync({
                        projectId: Number(id),
                        milestoneId: approvalMilestoneId ? Number(approvalMilestoneId) : null,
                        title: approvalTitle.trim(),
                        category: 'DELIVERABLE',
                        summary: approvalSummary.trim() || null,
                        deliverables: approvalDeliverables
                          .split(',')
                          .map((s) => s.trim())
                          .filter(Boolean),
                        dueDate: approvalDueDate || null,
                      });
                      toast({
                        title: 'Client sign-off requested',
                        description: 'Client contacts have been notified in the Client Portal.',
                        variant: 'success',
                      });
                      setApprovalTitle('');
                      setApprovalMilestoneId('');
                      setApprovalSummary('');
                      setApprovalDeliverables('');
                      setApprovalDueDate('');
                      setApprovalOpen(false);
                    } catch (err) {
                      toast({
                        title: 'Unable to send sign-off request',
                        description: err?.message || 'Check permissions and inputs.',
                        variant: 'error',
                      });
                    }
                  }}
                  className="space-y-3"
                >
                  <FormField id="approval-title" label="Approval Title" required>
                    <Input
                      value={approvalTitle}
                      onChange={(e) => setApprovalTitle(e.target.value)}
                      placeholder="e.g., Phase 1 Architecture & UI Sign-Off"
                      required
                    />
                  </FormField>
                  {milestones.length > 0 && (
                    <FormField id="approval-milestone" label="Linked Milestone (optional)">
                      <select
                        id="approval-milestone"
                        value={approvalMilestoneId}
                        onChange={(e) => setApprovalMilestoneId(e.target.value)}
                        className="flex h-10 w-full rounded-md border border-surface-border bg-surface-white px-3 py-2 text-sm text-ink-primary"
                      >
                        <option value="">None (project-level)</option>
                        {milestones.map((ms) => (
                          <option key={ms.id} value={ms.id}>
                            {ms.title}
                          </option>
                        ))}
                      </select>
                    </FormField>
                  )}
                  <FormField id="approval-summary" label="Summary">
                    <Textarea
                      rows={2}
                      value={approvalSummary}
                      onChange={(e) => setApprovalSummary(e.target.value)}
                      placeholder="Describe what the client should review and approve..."
                    />
                  </FormField>
                  <FormField id="approval-deliverables" label="Deliverables (comma-separated)">
                    <Input
                      value={approvalDeliverables}
                      onChange={(e) => setApprovalDeliverables(e.target.value)}
                      placeholder="e.g., Staging deployment, Test report"
                    />
                  </FormField>
                  <FormField id="approval-due" label="Due Date">
                    <Input
                      type="date"
                      value={approvalDueDate}
                      onChange={(e) => setApprovalDueDate(e.target.value)}
                    />
                  </FormField>
                  <DialogFooter>
                    <Button
                      type="button"
                      variant="outline"
                      onClick={() => setApprovalOpen(false)}
                      disabled={createApprovalMutation.isPending}
                    >
                      Cancel
                    </Button>
                    <Button type="submit" disabled={createApprovalMutation.isPending}>
                      {createApprovalMutation.isPending ? 'Sending...' : 'Send Sign-Off Request'}
                    </Button>
                  </DialogFooter>
                </form>
              </DialogContent>
            </Dialog>
          )}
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
                <FormField
                  id="edit-project-budget"
                  label="Approved Budget"
                  error={editForm.formState.errors.budgetAmount?.message}
                >
                  <Input type="number" step="0.01" min="0" {...editForm.register('budgetAmount')} />
                </FormField>
                <FormField
                  id="edit-project-currency"
                  label="Currency"
                  error={editForm.formState.errors.currency?.message}
                >
                  <Input maxLength={10} {...editForm.register('currency')} />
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

      <Card aria-label="Project budget and payment summary">
        <CardHeader className="pb-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <CardTitle className="text-base">Budget &amp; Payment Summary</CardTitle>
              <CardDescription>
                Approved project budget, client advance / invoice payments, and remaining balance due.
              </CardDescription>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              {project.budgetAmount != null &&
              project.remainingAmount != null &&
              Number(project.budgetAmount) > 0 &&
              Number(project.remainingAmount) === 0 ? (
                <Badge variant="success">Paid in Full</Badge>
              ) : Number(project.pendingVerificationAmount) > 0 ? (
                <Badge variant="warning">
                  Pending Verification:{' '}
                  {formatProjectCurrency(project.pendingVerificationAmount, project.currency)}
                </Badge>
              ) : null}
              {Number(project.remainingAmount) > 0 && capabilities.canUpdate ? (
                <Dialog open={paymentRequestOpen} onOpenChange={setPaymentRequestOpen}>
                  <DialogTrigger asChild>
                    <Button type="button" variant="primary" size="sm">
                      <Banknote className="h-4 w-4" aria-hidden="true" />
                      <span>Request Remaining Payment</span>
                    </Button>
                  </DialogTrigger>
                  <DialogContent className="max-w-lg">
                    <DialogHeader>
                      <DialogTitle>Request Remaining Payment from Client</DialogTitle>
                      <DialogDescription>
                        Send a Client Portal payment notification showing advance paid and the
                        remaining balance due for <strong>{project.name}</strong>.
                      </DialogDescription>
                    </DialogHeader>
                    <form
                      onSubmit={(e) => {
                        e.preventDefault();
                        requestPaymentMutation.mutate({
                          note: paymentRequestNote.trim() || null,
                          issueInvoice: paymentRequestIssueInvoice,
                        });
                      }}
                      className="space-y-4"
                    >
                      <div className="grid grid-cols-3 gap-2 rounded-md border border-surface-border bg-surface-canvas/50 p-3 text-xs">
                        <div>
                          <p className="text-ink-muted">Budget</p>
                          <p className="font-semibold text-navy-950">
                            {formatProjectCurrency(project.budgetAmount, project.currency)}
                          </p>
                        </div>
                        <div>
                          <p className="text-ink-muted">Advance / Paid</p>
                          <p className="font-semibold text-emerald-700">
                            {formatProjectCurrency(project.paidAmount ?? 0, project.currency)}
                          </p>
                        </div>
                        <div>
                          <p className="text-ink-muted">Remaining Due</p>
                          <p className="font-bold text-amber-700">
                            {formatProjectCurrency(project.remainingAmount, project.currency)}
                          </p>
                        </div>
                      </div>

                      <FormField id="payment-request-note" label="Message to Client (Optional)">
                        <Textarea
                          id="payment-request-note"
                          rows={2}
                          value={paymentRequestNote}
                          onChange={(e) => setPaymentRequestNote(e.target.value)}
                          placeholder="e.g., Phase milestone delivered. Kindly clear the remaining project balance via Client Billing."
                        />
                      </FormField>

                      <div className="flex items-start gap-2 rounded-md border border-surface-border bg-surface-canvas/40 p-3 text-sm">
                        <input
                          id="payment-request-issue-invoice"
                          type="checkbox"
                          className="mt-1 h-4 w-4 rounded border-surface-border"
                          checked={paymentRequestIssueInvoice}
                          onChange={(e) => setPaymentRequestIssueInvoice(e.target.checked)}
                        />
                        <label htmlFor="payment-request-issue-invoice" className="cursor-pointer">
                          <span className="font-medium text-navy-950">
                            Also issue an unpaid Tax Invoice for the remaining balance
                          </span>
                          <span className="block text-xs text-ink-muted">
                            Creates an invoice for{' '}
                            {formatProjectCurrency(project.remainingAmount, project.currency)} so
                            the client can pay via Razorpay / Stripe or submit UPI/bank proof.
                          </span>
                        </label>
                      </div>

                      <DialogFooter>
                        <Button
                          type="button"
                          variant="outline"
                          onClick={() => setPaymentRequestOpen(false)}
                          disabled={requestPaymentMutation.isPending}
                        >
                          Cancel
                        </Button>
                        <Button type="submit" disabled={requestPaymentMutation.isPending}>
                          {requestPaymentMutation.isPending ? 'Sending...' : 'Notify Client Now'}
                        </Button>
                      </DialogFooter>
                    </form>
                  </DialogContent>
                </Dialog>
              ) : null}
            </div>
          </div>
        </CardHeader>
        <CardContent>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <div className="rounded-md border border-surface-border bg-surface-canvas/50 p-3">
              <p className="text-xs font-medium uppercase text-ink-muted">Project Budget</p>
              <p className="mt-1 text-lg font-semibold text-navy-950">
                {project.budgetAmount != null
                  ? formatProjectCurrency(project.budgetAmount, project.currency)
                  : 'Not specified'}
              </p>
            </div>
            <div className="rounded-md border border-surface-border bg-surface-canvas/50 p-3">
              <p className="text-xs font-medium uppercase text-ink-muted">Advance Paid</p>
              <p className="mt-1 text-lg font-semibold text-emerald-700">
                {formatProjectCurrency(project.advancePaidAmount ?? 0, project.currency)}
              </p>
            </div>
            <div className="rounded-md border border-surface-border bg-surface-canvas/50 p-3">
              <p className="text-xs font-medium uppercase text-ink-muted">Total Paid by Client</p>
              <p className="mt-1 text-lg font-semibold text-emerald-700">
                {formatProjectCurrency(project.paidAmount ?? 0, project.currency)}
              </p>
              {Number(project.invoicePaidAmount) > 0 ? (
                <p className="mt-0.5 text-[11px] text-ink-muted">
                  Includes {formatProjectCurrency(project.invoicePaidAmount, project.currency)} via
                  invoices
                </p>
              ) : null}
            </div>
            <div className="rounded-md border border-surface-border bg-surface-canvas/50 p-3">
              <p className="text-xs font-medium uppercase text-ink-muted">Remaining Payment Due</p>
              <p
                className={`mt-1 text-lg font-semibold ${
                  Number(project.remainingAmount) > 0 ? 'text-amber-700' : 'text-navy-950'
                }`}
              >
                {project.remainingAmount != null
                  ? formatProjectCurrency(project.remainingAmount, project.currency)
                  : '—'}
              </p>
            </div>
          </div>
        </CardContent>
      </Card>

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
          <TabsTrigger value="history">
            <Calendar className="mr-1.5 h-3.5 w-3.5" aria-hidden="true" />
            <span>Budget &amp; Status History ({(statusHistoryQuery.data || []).length})</span>
          </TabsTrigger>
          <TabsTrigger value="collaboration">
            <Users className="mr-1.5 h-3.5 w-3.5" aria-hidden="true" />
            <span>Client Feedback &amp; Messages</span>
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

        <TabsContent value="history" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle className="text-base">Commercial &amp; Requirements Summary</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3 text-sm">
              <div className="flex flex-wrap gap-6">
                <div>
                  <span className="text-xs uppercase text-ink-muted">Approved Budget</span>
                  <p className="font-semibold text-navy-950">
                    {project.budgetAmount != null
                      ? formatProjectCurrency(project.budgetAmount, project.currency)
                      : 'Not specified'}
                  </p>
                </div>
                <div>
                  <span className="text-xs uppercase text-ink-muted">Advance / Paid</span>
                  <p className="font-semibold text-emerald-700">
                    {formatProjectCurrency(project.paidAmount ?? 0, project.currency)}
                    {Number(project.advancePaidAmount) > 0
                      ? ` (Advance: ${formatProjectCurrency(project.advancePaidAmount, project.currency)})`
                      : ''}
                  </p>
                </div>
                <div>
                  <span className="text-xs uppercase text-ink-muted">Remaining Balance</span>
                  <p className="font-semibold text-amber-700">
                    {project.remainingAmount != null
                      ? formatProjectCurrency(project.remainingAmount, project.currency)
                      : '—'}
                  </p>
                </div>
                <div>
                  <span className="text-xs uppercase text-ink-muted">Admin Completion Verification</span>
                  <p className="font-medium text-ink-primary">
                    {project.completedAt
                      ? `${project.verifiedByName || 'Admin'} on ${formatProjectDateTime(project.completedAt)}`
                      : 'Pending completion'}
                  </p>
                </div>
                <div>
                  <span className="text-xs uppercase text-ink-muted">Client Confirmation</span>
                  <p className="font-medium text-ink-primary">
                    {project.clientConfirmedAt
                      ? `${project.clientConfirmedByName || 'Client'} on ${formatProjectDateTime(project.clientConfirmedAt)}`
                      : 'Awaiting client sign-off'}
                  </p>
                </div>
              </div>
              {project.requirementsText && (
                <div className="rounded-md border border-surface-border bg-surface-subtle p-3">
                  <p className="text-xs font-semibold uppercase text-ink-muted">Project Requirements</p>
                  <p className="mt-1 whitespace-pre-wrap text-ink-secondary">{project.requirementsText}</p>
                </div>
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="text-base">Project Status Transition Log</CardTitle>
            </CardHeader>
            <CardContent className="space-y-2">
              {(statusHistoryQuery.data || []).length === 0 ? (
                <p className="text-sm text-ink-muted">No status transitions recorded yet.</p>
              ) : (
                (statusHistoryQuery.data || []).map((entry) => (
                  <div key={entry.id} className="flex flex-wrap items-center justify-between gap-2 rounded border border-surface-border px-3 py-2 text-xs">
                    <div>
                      <Badge variant="neutral" className="mr-1.5">{entry.fromStatus || 'NEW'}</Badge>
                      <span>&rarr;</span>
                      <Badge variant="info" className="ml-1.5">{entry.toStatus}</Badge>
                      {entry.note && <span className="ml-2 text-ink-secondary">{entry.note}</span>}
                    </div>
                    <span className="text-ink-muted">
                      {entry.changedByName} &bull; {formatProjectDateTime(entry.changedAt)}
                    </span>
                  </div>
                ))
              )}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="collaboration">
          <ProjectCollaborationTabPanel projectId={id} />
        </TabsContent>
      </Tabs>
    </div>
  );
}
