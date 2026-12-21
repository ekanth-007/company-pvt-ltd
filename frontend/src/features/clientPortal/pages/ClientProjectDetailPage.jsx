import * as React from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, Calendar, Download, Eye, FileCheck2, FolderKanban, Lock } from 'lucide-react';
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
import { Skeleton } from '@/components/ui/Skeleton';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/Tabs';
import { openAuthenticatedDownload } from '@/services/api/download';
import { ClientBoundaryNotice } from '@/features/clientPortal/components/ClientBoundaryNotice';
import { ClientProjectCollaborationPanel } from '@/features/clientPortal/components/ClientProjectCollaborationPanel';
import { useClientProjectDetail } from '@/features/clientPortal/hooks/useClientPortalQueries';
import {
  API_CONTRACT_PENDING_CODE,
  requestClientDocumentDownload,
} from '@/features/clientPortal/services/clientPortalService';
import {
  formatProjectCurrency,
  formatProjectDate,
  formatProjectDateRange,
  getDocumentCategoryLabel,
  getMilestoneStatusMeta,
  getProjectStatusMeta,
} from '@/features/projects/constants/projectVocabulary';
import { useDocumentTitle } from '@/hooks/useDocumentTitle';

/**
 * Client Project Detail page (`/client/projects/:id`).
 * Shows client-approved project overview, milestone progress, and shared deliverables.
 */
export function ClientProjectDetailPage() {
  const { id } = useParams();
  const { toast } = useToast();
  const [previewDoc, setPreviewDoc] = React.useState(null);

  const detailQuery = useClientProjectDetail(id);
  const data = detailQuery.data;
  const project = data?.item || null;

  useDocumentTitle(project?.name ? `${project.name} — Client Projects` : 'Project Detail');

  const isContractPending = detailQuery.error?.code === API_CONTRACT_PENDING_CODE;

  const handleDownload = async (doc) => {
    try {
      const result = await requestClientDocumentDownload(doc);
      if (result.downloadUrl) {
        await openAuthenticatedDownload(result.downloadUrl, result.fileName || doc.fileName);
        return;
      }
      toast({
        title: 'Download authorized',
        description: `${doc.fileName} is authorized for client download; binary storage links are provided by the backend document service.`,
        variant: 'info',
      });
    } catch (err) {
      toast({
        title: 'Download unavailable',
        description: err?.message || 'Unable to download this deliverable.',
        variant: 'error',
      });
    }
  };

  if (detailQuery.isLoading) {
    return (
      <div className="space-y-6" aria-busy="true" aria-label="Loading client project details">
        <Skeleton className="h-8 w-44" />
        <Skeleton className="h-40 w-full" />
        <Skeleton className="h-64 w-full" />
      </div>
    );
  }

  if (detailQuery.isError) {
    return (
      <div className="space-y-4">
        <Button variant="ghost" size="sm" asChild>
          <Link to="/client/projects">
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            <span>Back to Projects</span>
          </Link>
        </Button>
        <ErrorState
          title={
            isContractPending
              ? 'Client Project API Contract Pending'
              : 'Unable to load project details'
          }
          description={detailQuery.error.message}
          onRetry={() => detailQuery.refetch()}
        />
      </div>
    );
  }

  if (!project) {
    return (
      <EmptyState
        title="Project unavailable"
        description="This project record could not be loaded."
      />
    );
  }

  const statusMeta = getProjectStatusMeta(project.status);
  const milestones = data?.milestones || [];
  const deliverables = data?.deliverables || [];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <Button variant="ghost" size="sm" asChild>
          <Link to="/client/projects">
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            <span>Back to Projects</span>
          </Link>
        </Button>

        <Button variant="outline" size="sm" asChild>
          <Link to="/client/documents">All Shared Deliverables</Link>
        </Button>
      </div>

      <ClientBoundaryNotice />

      <Card>
        <CardHeader className="space-y-3">
          <div className="flex flex-wrap items-center gap-2">
            <Badge variant="success" icon={FolderKanban}>
              {project.code || 'Client Project'}
            </Badge>
            <Badge variant={statusMeta.variant}>{statusMeta.label}</Badge>
            <Badge variant="neutral">{project.organizationName}</Badge>
          </div>
          <div>
            <CardTitle className="text-xl">{project.name}</CardTitle>
            <CardDescription className="mt-1">
              Delivery Lead: {project.deliveryLead?.name || 'Assigned Delivery Team'}
              {project.deliveryLead?.roleTitle ? ` · ${project.deliveryLead.roleTitle}` : ''}
            </CardDescription>
          </div>
        </CardHeader>
        <CardContent className="space-y-4">
          {project.summary ? (
            <p className="text-sm leading-relaxed text-ink-primary">{project.summary}</p>
          ) : null}

          <div className="grid grid-cols-1 gap-4 rounded-none border border-surface-border bg-surface-canvas/50 p-4 sm:grid-cols-3">
            <div>
              <p className="text-xs font-medium text-ink-muted">Target Schedule</p>
              <p className="mt-1 flex items-center gap-1.5 text-sm font-semibold text-navy-950">
                <Calendar className="h-4 w-4 text-brand-blue" aria-hidden="true" />
                <span>{formatProjectDateRange(project.startDate, project.targetEndDate)}</span>
              </p>
            </div>
            <div>
              <p className="text-xs font-medium text-ink-muted">Overall Progress</p>
              <div className="mt-1 space-y-1.5">
                <p className="text-sm font-semibold text-navy-950">
                  {typeof project.progressPercent === 'number'
                    ? `${project.progressPercent}%`
                    : '—'}
                </p>
                {typeof project.progressPercent === 'number' ? (
                  <div
                    role="progressbar"
                    aria-label={`${project.name} overall progress`}
                    aria-valuemin={0}
                    aria-valuemax={100}
                    aria-valuenow={project.progressPercent}
                    className="h-2 w-full overflow-hidden rounded-full bg-surface-border"
                  >
                    <div
                      className="h-full rounded-full bg-brand-teal"
                      style={{ width: `${project.progressPercent}%` }}
                    />
                  </div>
                ) : null}
              </div>
            </div>
            <div>
              <p className="text-xs font-medium text-ink-muted">Shared Deliverables</p>
              <p className="mt-1 flex items-center gap-1.5 text-sm font-semibold text-navy-950">
                <FileCheck2 className="h-4 w-4 text-brand-teal" aria-hidden="true" />
                <span>{deliverables.length} files</span>
              </p>
            </div>
          </div>

          {project.budgetAmount != null || project.paidAmount != null ? (
            <div className="grid grid-cols-1 gap-4 rounded-none border border-surface-border bg-surface-white p-4 sm:grid-cols-4">
              <div>
                <p className="text-xs font-medium text-ink-muted">Project Budget</p>
                <p className="mt-1 text-base font-semibold text-navy-950">
                  {project.budgetAmount != null
                    ? formatProjectCurrency(project.budgetAmount, project.currency)
                    : 'Not specified'}
                </p>
              </div>
              <div>
                <p className="text-xs font-medium text-ink-muted">Advance / Paid</p>
                <p className="mt-1 text-base font-semibold text-emerald-700">
                  {formatProjectCurrency(project.paidAmount ?? 0, project.currency)}
                </p>
                {Number(project.advancePaidAmount) > 0 ? (
                  <p className="mt-0.5 text-[11px] text-ink-muted">
                    Advance: {formatProjectCurrency(project.advancePaidAmount, project.currency)}
                  </p>
                ) : null}
              </div>
              <div>
                <p className="text-xs font-medium text-ink-muted">Remaining Balance</p>
                <p
                  className={`mt-1 text-base font-semibold ${
                    Number(project.remainingAmount) > 0 ? 'text-amber-700' : 'text-navy-950'
                  }`}
                >
                  {project.remainingAmount != null
                    ? formatProjectCurrency(project.remainingAmount, project.currency)
                    : '—'}
                </p>
              </div>
              <div className="flex items-center justify-start sm:justify-end">
                <Button variant={Number(project.remainingAmount) > 0 ? 'primary' : 'outline'} size="sm" asChild>
                  <Link to={`/client/billing?tab=invoices&projectId=${project.id}`}>
                    {Number(project.remainingAmount) > 0 ? 'Pay Remaining Balance' : 'View Billing & Receipts'}
                  </Link>
                </Button>
              </div>
            </div>
          ) : null}
        </CardContent>
      </Card>

      <Tabs defaultValue="milestones" className="space-y-4">
        <TabsList>
          <TabsTrigger value="milestones">Milestones ({milestones.length})</TabsTrigger>
          <TabsTrigger value="deliverables">
            Shared Deliverables ({deliverables.length})
          </TabsTrigger>
          <TabsTrigger value="collaboration">Feedback &amp; Messages</TabsTrigger>
        </TabsList>

        <TabsContent value="milestones">
          <Card>
            <CardHeader>
              <CardTitle className="text-base">Milestone Timeline &amp; Progress</CardTitle>
              <CardDescription>
                Client-approved milestones and target delivery dates.
              </CardDescription>
            </CardHeader>
            <CardContent>
              {milestones.length === 0 ? (
                <EmptyState
                  title="No milestones published"
                  description="No client-visible milestones are currently attached to this project."
                  className="py-6"
                />
              ) : (
                <ul className="space-y-3">
                  {milestones.map((ms) => {
                    const msMeta = getMilestoneStatusMeta(ms.status);
                    return (
                      <li
                        key={ms.id}
                        className="space-y-2 rounded-none border border-surface-border bg-surface-canvas/50 p-4"
                      >
                        <div className="flex flex-wrap items-start justify-between gap-3">
                          <div className="space-y-1">
                            <p className="text-sm font-semibold text-navy-950">{ms.title}</p>
                            <p className="text-xs text-ink-muted">
                              Target date {formatProjectDate(ms.dueDate)}
                            </p>
                          </div>
                          <Badge variant={msMeta.variant}>{msMeta.label}</Badge>
                        </div>

                        {ms.deliverableSummary ? (
                          <p className="text-sm text-ink-primary">{ms.deliverableSummary}</p>
                        ) : null}

                        {typeof ms.progressPercent === 'number' ? (
                          <div className="flex items-center gap-2">
                            <div
                              role="progressbar"
                              aria-label={`${ms.title} progress`}
                              aria-valuemin={0}
                              aria-valuemax={100}
                              aria-valuenow={ms.progressPercent}
                              className="h-2 flex-1 overflow-hidden rounded-full bg-surface-border"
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
        </TabsContent>

        <TabsContent value="deliverables">
          <Card>
            <CardHeader>
              <CardTitle className="text-base">Client-Visible Deliverables</CardTitle>
              <CardDescription>
                Documents explicitly shared with your organization for this project.
              </CardDescription>
            </CardHeader>
            <CardContent>
              {deliverables.length === 0 ? (
                <EmptyState
                  title="No shared deliverables yet"
                  description="Deliverables shared for client review on this project will appear here."
                  className="py-6"
                />
              ) : (
                <ul className="space-y-3">
                  {deliverables.map((doc) => (
                    <li
                      key={doc.id}
                      className="flex flex-col gap-3 rounded-none border border-surface-border bg-surface-white p-4 sm:flex-row sm:items-center sm:justify-between"
                    >
                      <div className="min-w-0 space-y-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <Badge variant="success">Client-Visible</Badge>
                          <Badge variant="neutral">{getDocumentCategoryLabel(doc.category)}</Badge>
                          {doc.version ? <Badge variant="accent">{doc.version}</Badge> : null}
                        </div>
                        <p className="text-sm font-semibold text-navy-950">{doc.title}</p>
                        <p className="text-xs text-ink-muted">
                          {doc.fileName}
                          {doc.fileSizeLabel ? ` · ${doc.fileSizeLabel}` : ''} · Shared{' '}
                          {formatProjectDate(doc.sharedAt)}
                        </p>
                      </div>

                      <div className="flex flex-wrap items-center gap-2 sm:shrink-0">
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          disabled={doc.capabilities?.canPreview === false}
                          onClick={() => setPreviewDoc(doc)}
                        >
                          <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>Preview</span>
                        </Button>
                        <Button
                          type="button"
                          variant="primary"
                          size="sm"
                          disabled={!doc.capabilities?.canDownload}
                          onClick={() => handleDownload(doc)}
                        >
                          {doc.capabilities?.canDownload ? (
                            <Download className="h-3.5 w-3.5" aria-hidden="true" />
                          ) : (
                            <Lock className="h-3.5 w-3.5" aria-hidden="true" />
                          )}
                          <span>Download</span>
                        </Button>
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="collaboration">
          <ClientProjectCollaborationPanel project={project} />
        </TabsContent>
      </Tabs>

      <Dialog open={Boolean(previewDoc)} onOpenChange={(open) => !open && setPreviewDoc(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{previewDoc?.title || 'Deliverable Preview'}</DialogTitle>
            <DialogDescription>
              {previewDoc?.fileName} · {getDocumentCategoryLabel(previewDoc?.category)}
            </DialogDescription>
          </DialogHeader>
          {previewDoc ? (
            <div className="space-y-3 text-sm">
              <div className="flex flex-wrap gap-2">
                <Badge variant="success">Client-Visible</Badge>
                {previewDoc.version ? <Badge variant="neutral">{previewDoc.version}</Badge> : null}
              </div>
              {previewDoc.description ? (
                <p className="text-ink-primary">{previewDoc.description}</p>
              ) : null}
              <dl className="grid grid-cols-2 gap-3 rounded-none border border-surface-border bg-surface-canvas/50 p-3 text-xs">
                <div>
                  <dt className="text-ink-muted">Shared By</dt>
                  <dd className="font-semibold text-navy-950">{previewDoc.sharedBy}</dd>
                </div>
                <div>
                  <dt className="text-ink-muted">Shared Date</dt>
                  <dd className="font-semibold text-navy-950">
                    {formatProjectDate(previewDoc.sharedAt)}
                  </dd>
                </div>
                <div>
                  <dt className="text-ink-muted">MIME Type</dt>
                  <dd className="font-semibold text-navy-950">{previewDoc.mimeType || '—'}</dd>
                </div>
                <div>
                  <dt className="text-ink-muted">File Size</dt>
                  <dd className="font-semibold text-navy-950">{previewDoc.fileSizeLabel || '—'}</dd>
                </div>
              </dl>
            </div>
          ) : null}
          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => setPreviewDoc(null)}>
              Close
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
