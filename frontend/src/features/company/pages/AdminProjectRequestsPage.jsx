import * as React from 'react';
import { Link } from 'react-router-dom';
import {
  CheckCircle2,
  ClipboardList,
  ExternalLink,
  FileText,
  FolderPlus,
  Loader2,
  Search,
  XCircle,
} from 'lucide-react';
import { EmptyState } from '@/components/feedback/EmptyState';
import { ErrorState } from '@/components/feedback/ErrorState';
import { useToast } from '@/components/feedback/ToastProvider';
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
import { Textarea } from '@/components/ui/Textarea';
import { openAuthenticatedDownload } from '@/services/api/download';
import {
  useAdminProjectRequests,
  useDecideProjectRequestMutation,
  useStaffUsersSelection,
} from '@/features/company/hooks/useCompanyWorkflow';
import { useDocumentTitle } from '@/hooks/useDocumentTitle';
import { formatCurrencyDisplay, formatDate } from '@/lib/utils/formatters';

const STATUS_BADGE = Object.freeze({
  PENDING: { label: 'Pending Review', variant: 'warning' },
  UNDER_REVIEW: { label: 'Under Review', variant: 'info' },
  APPROVED: { label: 'Approved & Project Created', variant: 'success' },
  REJECTED: { label: 'Rejected', variant: 'danger' },
});

const selectClassName =
  'flex h-10 w-full rounded-md border border-surface-border bg-surface-white px-3 py-2 text-sm text-ink-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-blue focus-visible:ring-offset-2';

export function AdminProjectRequestsPage() {
  useDocumentTitle('Project Requests');
  const { toast } = useToast();

  const [statusFilter, setStatusFilter] = React.useState('ALL');
  const [search, setSearch] = React.useState('');
  const [selectedRequest, setSelectedRequest] = React.useState(null);
  const [decisionMode, setDecisionMode] = React.useState('APPROVED');
  const [ownerId, setOwnerId] = React.useState('');
  const [budgetAmount, setBudgetAmount] = React.useState('');
  const [startDate, setStartDate] = React.useState('');
  const [targetEndDate, setTargetEndDate] = React.useState('');
  const [reviewNotes, setReviewNotes] = React.useState('');

  const requestsQuery = useAdminProjectRequests({
    status: statusFilter,
    search: search.trim() || undefined,
    page: 1,
    pageSize: 50,
  });
  const usersQuery = useStaffUsersSelection(Boolean(selectedRequest));
  const decideMutation = useDecideProjectRequestMutation();

  const items = requestsQuery.data?.items || [];
  const capabilities = requestsQuery.data?.capabilities || {};
  const staffOptions = React.useMemo(() => {
    const users = usersQuery.data || [];
    return users.filter((u) =>
      ['PROJECT_MANAGER', 'ADMIN', 'SUPER_ADMIN', 'DEVELOPER'].includes(String(u.role || '').toUpperCase())
    );
  }, [usersQuery.data]);

  const openDecisionDialog = (req, mode) => {
    setSelectedRequest(req);
    setDecisionMode(mode);
    setOwnerId('');
    setBudgetAmount(req.budgetAmount != null ? String(req.budgetAmount) : '');
    setStartDate(new Date().toISOString().slice(0, 10));
    setTargetEndDate(req.expectedDeadline ? String(req.expectedDeadline).slice(0, 10) : '');
    setReviewNotes('');
  };

  const handleSubmitDecision = async (event) => {
    event.preventDefault();
    if (!selectedRequest) return;
    try {
      const result = await decideMutation.mutateAsync({
        id: selectedRequest.id,
        payload: {
          decision: decisionMode,
          reviewNotes: reviewNotes.trim() || null,
          ownerId: decisionMode === 'APPROVED' && ownerId ? Number(ownerId) : null,
          budgetAmount: decisionMode === 'APPROVED' && budgetAmount ? Number(budgetAmount) : null,
          startDate: decisionMode === 'APPROVED' && startDate ? startDate : null,
          targetEndDate: decisionMode === 'APPROVED' && targetEndDate ? targetEndDate : null,
        },
      });
      toast({
        title: decisionMode === 'APPROVED' ? 'Request Approved & Project Created' : 'Project Request Declined',
        description:
          decisionMode === 'APPROVED'
            ? `Created project ${result.createdProjectCode || ''} from ${selectedRequest.requestCode}.`
            : `Marked ${selectedRequest.requestCode} as rejected.`,
        variant: decisionMode === 'APPROVED' ? 'success' : 'info',
      });
      setSelectedRequest(null);
    } catch (error) {
      toast({
        title: 'Unable to save decision',
        description: error?.message || 'Could not process project request decision.',
        variant: 'error',
      });
    }
  };

  if (requestsQuery.isError) {
    return <ErrorState error={requestsQuery.error} onRetry={() => requestsQuery.refetch()} />;
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold text-ink-primary">Client Project Requests</h1>
          <p className="mt-1 text-sm text-ink-secondary">
            Review incoming client project proposals, assign Project Managers, set budgets &amp; deadlines, and initialize delivery projects.
          </p>
        </div>
        <Badge variant="info" className="text-xs">
          Pending Review: {requestsQuery.data?.summary?.pendingCount ?? items.filter((i) => i.status === 'PENDING').length}
        </Badge>
      </div>

      <Card>
        <CardContent className="flex flex-wrap items-center gap-3 pt-6">
          <div className="relative min-w-[240px] flex-1">
            <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-ink-muted" />
            <Input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search request code, title, or client..."
              className="pl-9"
              aria-label="Search project requests"
            />
          </div>
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className={`${selectClassName} sm:w-48`}
            aria-label="Filter project requests by status"
          >
            <option value="ALL">All Statuses</option>
            <option value="PENDING">Pending</option>
            <option value="APPROVED">Approved</option>
            <option value="REJECTED">Rejected</option>
          </select>
        </CardContent>
      </Card>

      {requestsQuery.isLoading ? (
        <Card>
          <CardContent className="flex items-center gap-2 py-10 text-sm text-ink-secondary">
            <Loader2 className="h-4 w-4 animate-spin" />
            Loading client project requests...
          </CardContent>
        </Card>
      ) : items.length === 0 ? (
        <EmptyState
          icon={ClipboardList}
          title="No project requests found"
          description="Client project submissions awaiting admin review will appear here."
        />
      ) : (
        <div className="space-y-4">
          {items.map((req) => {
            const badge = STATUS_BADGE[req.status] || { label: req.status, variant: 'neutral' };
            const isPending = req.status === 'PENDING' || req.status === 'UNDER_REVIEW';
            return (
              <Card key={req.id}>
                <CardHeader className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <Badge variant="neutral" className="font-mono text-xs">{req.requestCode}</Badge>
                      <Badge variant={badge.variant}>{badge.label}</Badge>
                      <span className="text-xs text-ink-muted">
                        Submitted {formatDate(req.createdAt)} by {req.requestedByName || 'Client'}
                      </span>
                    </div>
                    <CardTitle className="mt-2 text-lg">{req.title}</CardTitle>
                    <CardDescription className="mt-1">
                      Client: <strong className="text-ink-primary">{req.organizationName}</strong>
                      {req.budgetAmount != null && (
                        <> &bull; Budget: <strong className="text-ink-primary">{formatCurrencyDisplay(req.budgetAmount, req.currency || 'INR')}</strong></>
                      )}
                      {req.expectedDeadline && (
                        <> &bull; Target Deadline: <strong className="text-ink-primary">{formatDate(req.expectedDeadline)}</strong></>
                      )}
                    </CardDescription>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    {req.createdProjectId && (
                      <Button asChild size="sm" variant="outline">
                        <Link to={`/admin/projects/${req.createdProjectId}`}>
                          <ExternalLink className="mr-1.5 h-3.5 w-3.5" />
                          Open Project ({req.createdProjectCode})
                        </Link>
                      </Button>
                    )}
                    {isPending && (capabilities.canApprove ?? true) && (
                      <>
                        <Button
                          size="sm"
                          onClick={() => openDecisionDialog(req, 'APPROVED')}
                        >
                          <CheckCircle2 className="mr-1.5 h-4 w-4" />
                          Approve &amp; Assign PM
                        </Button>
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => openDecisionDialog(req, 'REJECTED')}
                        >
                          <XCircle className="mr-1.5 h-4 w-4" />
                          Reject
                        </Button>
                      </>
                    )}
                  </div>
                </CardHeader>
                <CardContent className="space-y-3 border-t border-surface-border pt-4 text-sm">
                  <p className="whitespace-pre-wrap text-ink-secondary">{req.description}</p>
                  {Array.isArray(req.requiredServices) && req.requiredServices.length > 0 && (
                    <div className="flex flex-wrap gap-1.5">
                      {req.requiredServices.map((srv) => (
                        <Badge key={srv} variant="neutral" className="text-xs">{srv}</Badge>
                      ))}
                    </div>
                  )}
                  {Array.isArray(req.referenceDocuments) && req.referenceDocuments.length > 0 && (
                    <div className="rounded-md bg-surface-subtle p-3">
                      <p className="mb-1.5 text-xs font-semibold uppercase tracking-wide text-ink-muted">
                        Reference Documents
                      </p>
                      <div className="flex flex-wrap gap-2">
                        {req.referenceDocuments.map((doc) => (
                          <button
                            key={doc.id}
                            type="button"
                            onClick={() =>
                              openAuthenticatedDownload(
                                doc.downloadUrl || `/api/documents/${doc.id}/download`,
                                doc.fileName || doc.title || 'document'
                              )
                            }
                            className="inline-flex items-center gap-1 rounded border border-surface-border bg-surface-white px-2.5 py-1 text-xs text-brand-blue hover:bg-surface-canvas"
                          >
                            <FileText className="h-3.5 w-3.5" />
                            <span>{doc.title || doc.fileName}</span>
                          </button>
                        ))}
                      </div>
                    </div>
                  )}
                  {req.reviewNotes && (
                    <p className="text-xs text-ink-muted">
                      Review note ({req.reviewedByName || 'Admin'}): {req.reviewNotes}
                    </p>
                  )}
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}

      <Dialog open={Boolean(selectedRequest)} onOpenChange={(open) => !open && setSelectedRequest(null)}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <FolderPlus className="h-5 w-5 text-brand-blue" />
              {decisionMode === 'APPROVED' ? 'Approve Request & Initialize Project' : 'Reject Project Request'}
            </DialogTitle>
            <DialogDescription>
              {selectedRequest?.requestCode} &mdash; {selectedRequest?.title} ({selectedRequest?.organizationName})
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleSubmitDecision} className="space-y-4">
            {decisionMode === 'APPROVED' && (
              <>
                <div className="space-y-1.5">
                  <Label htmlFor="pr-pm-select">Assign Project Manager</Label>
                  <select
                    id="pr-pm-select"
                    value={ownerId}
                    onChange={(e) => setOwnerId(e.target.value)}
                    className={selectClassName}
                    required
                  >
                    <option value="">Select Project Manager...</option>
                    {staffOptions.map((u) => (
                      <option key={u.id} value={u.id}>
                        {u.name || u.fullName || u.email} ({u.role})
                      </option>
                    ))}
                  </select>
                </div>
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                  <div className="space-y-1.5">
                    <Label htmlFor="pr-budget">Approved Budget ({selectedRequest?.currency || 'INR'})</Label>
                    <Input
                      id="pr-budget"
                      type="number"
                      min="0"
                      step="1"
                      value={budgetAmount}
                      onChange={(e) => setBudgetAmount(e.target.value)}
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label htmlFor="pr-start">Start Date</Label>
                    <Input id="pr-start" type="date" value={startDate} onChange={(e) => setStartDate(e.target.value)} />
                  </div>
                  <div className="space-y-1.5">
                    <Label htmlFor="pr-deadline">Target Deadline</Label>
                    <Input id="pr-deadline" type="date" value={targetEndDate} onChange={(e) => setTargetEndDate(e.target.value)} />
                  </div>
                </div>
              </>
            )}
            <div className="space-y-1.5">
              <Label htmlFor="pr-notes">{decisionMode === 'APPROVED' ? 'Kickoff Notes' : 'Rejection Reason'}</Label>
              <Textarea
                id="pr-notes"
                rows={3}
                value={reviewNotes}
                onChange={(e) => setReviewNotes(e.target.value)}
                required={decisionMode === 'REJECTED'}
                placeholder={
                  decisionMode === 'APPROVED'
                    ? 'Optional kickoff instructions for the Project Manager...'
                    : 'Explain why this request is declined...'
                }
              />
            </div>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setSelectedRequest(null)}>
                Cancel
              </Button>
              <Button type="submit" disabled={decideMutation.isPending}>
                {decideMutation.isPending && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                {decisionMode === 'APPROVED' ? 'Approve & Create Project' : 'Confirm Rejection'}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
