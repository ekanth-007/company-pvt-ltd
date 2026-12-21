import * as React from 'react';
import { zodResolver } from '@hookform/resolvers/zod';
import { Controller, useForm } from 'react-hook-form';
import { Download, Eye, FileCheck2, FileText, Loader2, Lock, Plus } from 'lucide-react';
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
import { openAuthenticatedDownload } from '@/services/api/download';
import { Textarea } from '@/components/ui/Textarea';
import {
  DOCUMENT_CATEGORIES,
  VISIBILITY_SCOPES,
  formatProjectDate,
  getDocumentCategoryLabel,
  getVisibilityScopeMeta,
} from '@/features/projects/constants/projectVocabulary';
import { useRegisterDocumentMetadataMutation } from '@/features/projects/hooks/useProjectQueries';
import { documentMetadataSchema } from '@/features/projects/schemas/projectSchemas';
import {
  partitionByVisibility,
  requestDocumentDownload,
} from '@/features/projects/services/projectsService';

function DocumentCard({ doc, onPreview, onDownload, downloadingId }) {
  const visibilityMeta = getVisibilityScopeMeta(doc.visibilityScope);
  const isClientVisible = visibilityMeta.value === 'CLIENT_VISIBLE';
  const capabilities = doc.capabilities || {};
  const canPreview = Boolean(capabilities.canPreview);
  const canDownload = Boolean(capabilities.canDownload);
  const isDownloading = downloadingId === doc.id;

  return (
    <li
      className={`rounded-none border p-4 ${
        isClientVisible
          ? 'border-surface-border bg-surface-white'
          : 'border-navy-800/30 bg-surface-canvas'
      }`}
    >
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div className="min-w-0 space-y-1.5">
          <div className="flex flex-wrap items-center gap-2">
            <Badge variant={visibilityMeta.badgeVariant} icon={isClientVisible ? Eye : Lock}>
              {visibilityMeta.label}
            </Badge>
            <Badge variant="neutral">{getDocumentCategoryLabel(doc.category)}</Badge>
            {doc.version ? <Badge variant="accent">{doc.version}</Badge> : null}
          </div>

          <h4 className="text-sm font-semibold text-navy-950">{doc.title}</h4>
          <p className="truncate text-xs font-medium text-ink-muted">
            {doc.fileName}
            {doc.fileSizeLabel ? ` · ${doc.fileSizeLabel}` : ''}
            {doc.mimeType ? ` · ${doc.mimeType}` : ''}
          </p>
        </div>

        <div className="flex shrink-0 flex-wrap items-center gap-2">
          <Button
            type="button"
            variant="outline"
            size="sm"
            disabled={!canPreview}
            onClick={() => onPreview(doc)}
            aria-label={`Preview ${doc.title}`}
          >
            <Eye className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Preview</span>
          </Button>
          <Button
            type="button"
            variant="primary"
            size="sm"
            disabled={!canDownload || isDownloading}
            onClick={() => onDownload(doc)}
            aria-label={`Download ${doc.title}`}
          >
            <Download className="h-3.5 w-3.5" aria-hidden="true" />
            <span>{isDownloading ? 'Preparing...' : 'Download'}</span>
          </Button>
        </div>
      </div>

      {doc.description ? (
        <p className="mt-2.5 text-sm text-ink-primary">{doc.description}</p>
      ) : null}

      {doc.internalNotes ? (
        <div
          className="mt-3 rounded-md border border-navy-800/20 bg-navy-950/5 px-3 py-2 text-xs text-navy-950"
          aria-label="Internal staff document note"
        >
          <p className="inline-flex items-center gap-1.5 font-semibold">
            <Lock className="h-3 w-3" aria-hidden="true" />
            <span>Internal Staff Note (Not Client-Visible)</span>
          </p>
          <p className="mt-1 text-ink-muted">{doc.internalNotes}</p>
        </div>
      ) : null}

      <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-ink-muted">
        <span>Uploaded by {doc.uploadedBy || 'Staff'}</span>
        <span>Updated {formatProjectDate(doc.uploadedAt)}</span>
        {!canDownload ? (
          <span className="inline-flex items-center gap-1 font-medium text-amber-900">
            <Lock className="h-3 w-3" aria-hidden="true" />
            <span>Download restricted by backend policy</span>
          </span>
        ) : null}
      </div>
    </li>
  );
}

/**
 * Separated Client-Visible Deliverables and Internal-Only Staff Documents panel,
 * with capability-gated metadata registration, preview dialog, and download actions.
 */
export function DeliverablesList({
  projectId = '',
  documents = [],
  clientVisibleItems,
  internalOnlyItems,
  isLoading = false,
  error = null,
  onRetry,
  canUploadMetadata = false,
  milestones = [],
}) {
  const { toast } = useToast();
  const [uploadOpen, setUploadOpen] = React.useState(false);
  const [previewDoc, setPreviewDoc] = React.useState(null);
  const [downloadingId, setDownloadingId] = React.useState(null);

  const [selectedFile, setSelectedFile] = React.useState(null);
  const registerMutation = useRegisterDocumentMetadataMutation();

  const partitioned = React.useMemo(() => {
    if (Array.isArray(clientVisibleItems) && Array.isArray(internalOnlyItems)) {
      return { clientVisibleItems, internalOnlyItems };
    }
    return partitionByVisibility(documents);
  }, [documents, clientVisibleItems, internalOnlyItems]);

  const {
    register,
    control,
    handleSubmit,
    reset,
    setError,
    setValue,
    formState: { errors },
  } = useForm({
    resolver: zodResolver(documentMetadataSchema),
    defaultValues: {
      title: '',
      fileName: '',
      category: 'DELIVERABLE',
      visibilityScope: 'INTERNAL_ONLY',
      projectId: projectId || '',
      milestoneId: '',
      version: 'v1.0',
      mimeType: 'application/pdf',
      fileSizeLabel: '',
      description: '',
      internalNotes: '',
    },
  });

  React.useEffect(() => {
    if (uploadOpen) {
      setSelectedFile(null);
      reset({
        title: '',
        fileName: '',
        category: 'DELIVERABLE',
        visibilityScope: 'INTERNAL_ONLY',
        projectId: projectId || '',
        milestoneId: '',
        version: 'v1.0',
        mimeType: 'application/pdf',
        fileSizeLabel: '',
        description: '',
        internalNotes: '',
      });
    }
  }, [uploadOpen, projectId, reset]);

  const handleRegister = async (values) => {
    try {
      const targetProjectId = values.projectId || projectId || '';
      if (selectedFile) {
        const fd = new FormData();
        fd.append('file', selectedFile);
        if (targetProjectId) fd.append('projectId', String(targetProjectId));
        if (values.milestoneId) fd.append('milestoneId', String(values.milestoneId));
        if (values.title) fd.append('title', values.title.trim());
        if (values.category) fd.append('category', values.category);
        if (values.version) fd.append('version', values.version);
        if (values.visibilityScope) fd.append('visibilityScope', values.visibilityScope);
        if (values.description) fd.append('description', values.description);
        if (values.internalNotes) fd.append('internalNotes', values.internalNotes);
        await registerMutation.mutateAsync(fd);
      } else {
        await registerMutation.mutateAsync({
          ...values,
          projectId: targetProjectId,
        });
      }
      toast({
        title: selectedFile ? 'Deliverable file uploaded' : 'Document metadata registered',
        description: `${values.title} added under ${getVisibilityScopeMeta(values.visibilityScope).label} scope.`,
        variant: 'success',
      });
      setSelectedFile(null);
      setUploadOpen(false);
    } catch (err) {
      if (err?.fieldErrors && typeof err.fieldErrors === 'object') {
        for (const [field, message] of Object.entries(err.fieldErrors)) {
          if (message) setError(field, { type: 'server', message: String(message) });
        }
      }
      toast({
        title: 'Unable to register document',
        description: err?.message || 'Check your document metadata and try again.',
        variant: 'error',
      });
    }
  };

  const handleDownload = async (doc) => {
    setDownloadingId(doc.id);
    try {
      const result = await requestDocumentDownload(doc);
      if (result.url) {
        await openAuthenticatedDownload(result.url, result.fileName);
      }
      toast({
        title: 'Document download ready',
        description: result.simulatedMessage || `Prepared ${result.fileName} for download.`,
        variant: 'success',
      });
    } catch (err) {
      toast({
        title: 'Download blocked',
        description: err?.message || 'Unable to download document.',
        variant: 'error',
      });
    } finally {
      setDownloadingId(null);
    }
  };

  const totalCount = partitioned.clientVisibleItems.length + partitioned.internalOnlyItems.length;

  return (
    <Card>
      <CardHeader className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="space-y-1">
          <CardTitle className="text-base">Deliverables &amp; Project Documents</CardTitle>
          <CardDescription>
            Client-visible deliverables are strictly separated from internal-only staff documents
            and engineering notes.
          </CardDescription>
        </div>

        <Button
          type="button"
          variant="primary"
          size="sm"
          disabled={!canUploadMetadata}
          onClick={() => setUploadOpen(true)}
        >
          <Plus className="h-4 w-4" aria-hidden="true" />
          <span>Register Document</span>
        </Button>
      </CardHeader>

      <CardContent className="space-y-6">
        {isLoading ? (
          <div className="space-y-3" aria-busy="true" aria-label="Loading project documents">
            <Skeleton className="h-20 w-full" />
            <Skeleton className="h-24 w-full" />
          </div>
        ) : error ? (
          <ErrorState
            title={
              error?.code === 'API_CONTRACT_PENDING'
                ? 'Documents API Contract Pending'
                : 'Unable to load deliverables and documents'
            }
            description={error?.message}
            onRetry={onRetry}
          />
        ) : totalCount === 0 ? (
          <EmptyState
            icon={FileText}
            title="No project deliverables or documents yet"
            description="Register client-visible deliverables or internal-only staff documents when ready."
          />
        ) : (
          <div className="space-y-6">
            <section aria-label="Client-Visible Deliverables" className="space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="flex items-center gap-2 text-sm font-semibold text-navy-950">
                  <FileCheck2 className="h-4 w-4 text-brand-teal" aria-hidden="true" />
                  <span>Client-Visible Deliverables</span>
                </h3>
                <Badge variant="success" icon={Eye}>
                  {partitioned.clientVisibleItems.length} Client-Visible
                </Badge>
              </div>

              <Alert variant="info" title="Client Portal Sharing Boundary">
                <p>
                  Documents in this section carry the <strong>CLIENT_VISIBLE</strong> scope and may
                  be exposed in authorized Client Portal deliverable views.
                </p>
              </Alert>

              {partitioned.clientVisibleItems.length === 0 ? (
                <EmptyState
                  icon={FileCheck2}
                  title="No client-visible deliverables"
                  description="No files are currently marked Client-Visible for this project."
                />
              ) : (
                <ul className="space-y-3">
                  {partitioned.clientVisibleItems.map((doc) => (
                    <DocumentCard
                      key={doc.id}
                      doc={doc}
                      onPreview={setPreviewDoc}
                      onDownload={handleDownload}
                      downloadingId={downloadingId}
                    />
                  ))}
                </ul>
              )}
            </section>

            <section aria-label="Internal-Only Staff Documents" className="space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="flex items-center gap-2 text-sm font-semibold text-navy-950">
                  <Lock className="h-4 w-4 text-navy-800" aria-hidden="true" />
                  <span>Internal-Only Staff Documents</span>
                </h3>
                <Badge variant="internal" icon={Lock}>
                  {partitioned.internalOnlyItems.length} Internal Only
                </Badge>
              </div>

              <Alert variant="warning" title="Restricted Internal Staff Boundary">
                <p>
                  Files marked <strong>INTERNAL_ONLY</strong> and internal staff notes are strictly
                  isolated for Friendship staff and never exposed to clients.
                </p>
              </Alert>

              {partitioned.internalOnlyItems.length === 0 ? (
                <EmptyState
                  icon={Lock}
                  title="No internal-only staff documents"
                  description="Internal runbooks, security pre-audits, and staff working notes appear here."
                />
              ) : (
                <ul className="space-y-3">
                  {partitioned.internalOnlyItems.map((doc) => (
                    <DocumentCard
                      key={doc.id}
                      doc={doc}
                      onPreview={setPreviewDoc}
                      onDownload={handleDownload}
                      downloadingId={downloadingId}
                    />
                  ))}
                </ul>
              )}
            </section>
          </div>
        )}
      </CardContent>

      <Dialog open={uploadOpen} onOpenChange={setUploadOpen}>
        <DialogContent className="max-w-xl">
          <DialogHeader>
            <DialogTitle>Register Document Metadata</DialogTitle>
            <DialogDescription>
              Register a deliverable or internal document. Select the visibility boundary carefully;
              internal staff notes remain hidden from clients.
            </DialogDescription>
          </DialogHeader>

          <form noValidate onSubmit={handleSubmit(handleRegister)} className="space-y-4">
            <FormField id="doc-upload-file" label="Upload File (Optional — leave empty for metadata-only)">
              <Input
                id="doc-upload-file"
                type="file"
                disabled={registerMutation.isPending}
                onChange={(e) => {
                  const file = e.target.files?.[0] || null;
                  setSelectedFile(file);
                  if (file) {
                    setValue('fileName', file.name, { shouldValidate: true });
                    setValue('mimeType', file.type || 'application/octet-stream');
                  }
                }}
              />
            </FormField>

            <div className="grid gap-3 sm:grid-cols-2">
              <FormField
                id="doc-title"
                label="Document Title"
                required
                error={errors.title?.message}
              >
                <Input
                  placeholder="Architecture Blueprint v2.2"
                  disabled={registerMutation.isPending}
                  {...register('title')}
                />
              </FormField>

              <FormField
                id="doc-file-name"
                label="File Name"
                required
                error={errors.fileName?.message}
              >
                <Input
                  placeholder="Architecture_Blueprint_v2.2.pdf"
                  disabled={registerMutation.isPending}
                  {...register('fileName')}
                />
              </FormField>

              <FormField
                id="doc-category"
                label="Category"
                required
                error={errors.category?.message}
              >
                <Controller
                  control={control}
                  name="category"
                  render={({ field }) => (
                    <Select value={field.value} onValueChange={field.onChange}>
                      <SelectTrigger aria-label="Document category">
                        <SelectValue placeholder="Select category" />
                      </SelectTrigger>
                      <SelectContent>
                        {DOCUMENT_CATEGORIES.map((category) => (
                          <SelectItem key={category} value={category}>
                            {getDocumentCategoryLabel(category)}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  )}
                />
              </FormField>

              <FormField
                id="doc-visibility"
                label="Visibility Scope"
                required
                error={errors.visibilityScope?.message}
              >
                <Controller
                  control={control}
                  name="visibilityScope"
                  render={({ field }) => (
                    <Select value={field.value} onValueChange={field.onChange}>
                      <SelectTrigger aria-label="Document visibility scope">
                        <SelectValue placeholder="Select visibility" />
                      </SelectTrigger>
                      <SelectContent>
                        {VISIBILITY_SCOPES.map((scope) => (
                          <SelectItem key={scope} value={scope}>
                            {getVisibilityScopeMeta(scope).label}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  )}
                />
              </FormField>

              <FormField id="doc-version" label="Version" required error={errors.version?.message}>
                <Input
                  placeholder="v1.0"
                  disabled={registerMutation.isPending}
                  {...register('version')}
                />
              </FormField>

              <FormField id="doc-file-size" label="File Size" error={errors.fileSizeLabel?.message}>
                <Input
                  placeholder="1.5 MB"
                  disabled={registerMutation.isPending}
                  {...register('fileSizeLabel')}
                />
              </FormField>
            </div>

            {milestones.length > 0 ? (
              <FormField
                id="doc-milestone"
                label="Linked Milestone (Optional)"
                error={errors.milestoneId?.message}
              >
                <Controller
                  control={control}
                  name="milestoneId"
                  render={({ field }) => (
                    <Select
                      value={field.value || 'NONE'}
                      onValueChange={(val) => field.onChange(val === 'NONE' ? '' : val)}
                    >
                      <SelectTrigger aria-label="Linked milestone">
                        <SelectValue placeholder="None" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="NONE">None</SelectItem>
                        {milestones.map((ms) => (
                          <SelectItem key={ms.id} value={ms.id}>
                            {ms.title}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  )}
                />
              </FormField>
            ) : null}

            <FormField
              id="doc-description"
              label="Document Summary"
              error={errors.description?.message}
            >
              <Textarea
                rows={2}
                placeholder="Deliverable purpose or release notes..."
                disabled={registerMutation.isPending}
                {...register('description')}
              />
            </FormField>

            <FormField
              id="doc-internal-notes"
              label="Internal Staff Notes (Never Client-Visible)"
              error={errors.internalNotes?.message}
            >
              <Textarea
                rows={2}
                placeholder="Staff review notes or internal release caveats..."
                disabled={registerMutation.isPending}
                {...register('internalNotes')}
              />
            </FormField>

            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                onClick={() => setUploadOpen(false)}
                disabled={registerMutation.isPending}
              >
                Cancel
              </Button>
              <Button type="submit" variant="primary" disabled={registerMutation.isPending}>
                {registerMutation.isPending ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                    <span>Registering...</span>
                  </>
                ) : (
                  <span>Register Document</span>
                )}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      <Dialog open={Boolean(previewDoc)} onOpenChange={(open) => !open && setPreviewDoc(null)}>
        <DialogContent className="max-w-2xl">
          {previewDoc ? (
            <>
              <DialogHeader>
                <DialogTitle>{previewDoc.title}</DialogTitle>
                <DialogDescription>
                  {previewDoc.fileName} · {previewDoc.version || 'v1.0'} · Updated{' '}
                  {formatProjectDate(previewDoc.uploadedAt)}
                </DialogDescription>
              </DialogHeader>

              <div className="space-y-4">
                <div className="flex flex-wrap items-center gap-2">
                  <Badge
                    variant={getVisibilityScopeMeta(previewDoc.visibilityScope).badgeVariant}
                    icon={previewDoc.visibilityScope === 'CLIENT_VISIBLE' ? Eye : Lock}
                  >
                    {getVisibilityScopeMeta(previewDoc.visibilityScope).label}
                  </Badge>
                  <Badge variant="neutral">{getDocumentCategoryLabel(previewDoc.category)}</Badge>
                  {previewDoc.fileSizeLabel ? (
                    <Badge variant="neutral">{previewDoc.fileSizeLabel}</Badge>
                  ) : null}
                </div>

                <Alert
                  variant={getVisibilityScopeMeta(previewDoc.visibilityScope).alertVariant}
                  title={
                    previewDoc.visibilityScope === 'CLIENT_VISIBLE'
                      ? 'Client-Visible Deliverable'
                      : 'Internal-Only Staff Document'
                  }
                >
                  <p>{getVisibilityScopeMeta(previewDoc.visibilityScope).description}</p>
                </Alert>

                <div
                  role="region"
                  aria-label="Document metadata preview"
                  className="space-y-2 rounded-none border border-surface-border bg-surface-canvas p-4 text-sm"
                >
                  <p className="font-semibold text-navy-950">Document Summary</p>
                  <p className="text-ink-muted">
                    {previewDoc.description || 'No description provided.'}
                  </p>
                  {previewDoc.internalNotes ? (
                    <div className="mt-3 rounded border border-navy-800/20 bg-navy-950/5 p-3 text-xs">
                      <p className="font-semibold text-navy-950">
                        Internal Staff Note (Not Client-Visible)
                      </p>
                      <p className="mt-1 text-ink-muted">{previewDoc.internalNotes}</p>
                    </div>
                  ) : null}
                </div>
              </div>

              <DialogFooter>
                <Button type="button" variant="outline" onClick={() => setPreviewDoc(null)}>
                  Close Preview
                </Button>
                <Button
                  type="button"
                  variant="primary"
                  disabled={
                    !previewDoc.capabilities?.canDownload || downloadingId === previewDoc.id
                  }
                  onClick={() => handleDownload(previewDoc)}
                >
                  <Download className="h-4 w-4" aria-hidden="true" />
                  <span>
                    {downloadingId === previewDoc.id ? 'Preparing...' : 'Download Document'}
                  </span>
                </Button>
              </DialogFooter>
            </>
          ) : null}
        </DialogContent>
      </Dialog>
    </Card>
  );
}
