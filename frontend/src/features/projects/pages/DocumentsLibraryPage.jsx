import * as React from 'react';
import { Link } from 'react-router-dom';
import { zodResolver } from '@hookform/resolvers/zod';
import { Controller, useForm } from 'react-hook-form';
import {
  Download,
  Eye,
  FileCheck2,
  FileText,
  Loader2,
  Lock,
  Plus,
  Search,
  ShieldCheck,
} from 'lucide-react';
import { Alert } from '@/components/feedback/Alert';
import { ErrorState } from '@/components/feedback/ErrorState';
import { SuperAdminDeleteButton } from '@/components/feedback/SuperAdminDeleteButton';
import { useToast } from '@/components/feedback/ToastProvider';
import { FormField } from '@/components/forms/FormField';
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
  DialogTrigger,
} from '@/components/ui/Dialog';
import { openAuthenticatedDownload } from '@/services/api/download';
import { Input } from '@/components/ui/Input';
import { Label } from '@/components/ui/Label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/Select';
import { Textarea } from '@/components/ui/Textarea';
import { useOptionalAuth } from '@/features/auth/hooks/useAuth';
import {
  DOCUMENT_CATEGORIES,
  VISIBILITY_SCOPES,
  formatProjectDate,
  getDocumentCategoryLabel,
  getVisibilityScopeMeta,
} from '@/features/projects/constants/projectVocabulary';
import {
  useDeleteDocumentMutation,
  useDocumentsLibrary,
  useRegisterDocumentMetadataMutation,
  useToggleDocumentVisibilityMutation,
} from '@/features/projects/hooks/useProjectQueries';
import { documentMetadataSchema } from '@/features/projects/schemas/projectSchemas';
import {
  DEFAULT_DOCUMENTS_PAGE_SIZE,
  requestDocumentDownload,
} from '@/features/projects/services/projectsService';
import { useDocumentTitle } from '@/hooks/useDocumentTitle';

function hasDocumentWritePermission(user) {
  if (!user || !Array.isArray(user.permissions)) return true;
  const normalized = new Set(
    user.permissions.map((perm) =>
      String(perm || '')
        .trim()
        .toLowerCase()
        .replace(/\./g, ':')
    )
  );
  return (
    normalized.has('*') ||
    normalized.has('all') ||
    normalized.has('projects:write') ||
    normalized.has('documents:write') ||
    normalized.has('documents:create')
  );
}

/**
 * Global Role-Authorized Documents & Deliverables Library (`/admin/documents`).
 * Enforces explicit visual & data separation between `CLIENT_VISIBLE` deliverables
 * and `INTERNAL_ONLY` staff documents, with backend capability-gated actions.
 */
export function DocumentsLibraryPage() {
  useDocumentTitle('Documents Library');
  const { toast } = useToast();
  const auth = useOptionalAuth();
  const currentUser = auth?.user || null;

  const [search, setSearch] = React.useState('');
  const [visibilityFilter, setVisibilityFilter] = React.useState('ALL');
  const [categoryFilter, setCategoryFilter] = React.useState('ALL');
  const [projectFilter, setProjectFilter] = React.useState('ALL');
  const [page, setPage] = React.useState(1);
  const [registerOpen, setRegisterOpen] = React.useState(false);
  const [previewDoc, setPreviewDoc] = React.useState(null);
  const [downloadingId, setDownloadingId] = React.useState(null);
  const [selectedFile, setSelectedFile] = React.useState(null);

  const documentsQuery = useDocumentsLibrary({
    search: search.trim(),
    visibilityScope: visibilityFilter === 'ALL' ? '' : visibilityFilter,
    category: categoryFilter === 'ALL' ? '' : categoryFilter,
    projectId: projectFilter === 'ALL' ? '' : projectFilter,
    page,
    pageSize: DEFAULT_DOCUMENTS_PAGE_SIZE,
  });

  const registerMutation = useRegisterDocumentMetadataMutation();
  const deleteDocumentMutation = useDeleteDocumentMutation();
  const toggleVisibilityMutation = useToggleDocumentVisibilityMutation();
  const data = documentsQuery.data;
  const items = data?.items || [];
  const clientVisibleItems = data?.clientVisibleItems || [];
  const internalOnlyItems = data?.internalOnlyItems || [];
  const pagination = data?.pagination || { page: 1, totalPages: 1, totalItems: 0 };
  const projectOptions = data?.filters?.projects || [];
  const backendCapabilities = data?.capabilities || {};

  const canUploadMetadata =
    Boolean(backendCapabilities.canUploadMetadata) && hasDocumentWritePermission(currentUser);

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
      projectId: '',
      milestoneId: '',
      version: 'v1.0',
      mimeType: 'application/pdf',
      fileSizeLabel: '',
      description: '',
      internalNotes: '',
    },
  });

  const onRegisterDocument = async (values) => {
    try {
      if (selectedFile && !values.projectId) {
        setError('projectId', {
          type: 'manual',
          message: 'Select a linked project when uploading a physical file.',
        });
        toast({
          title: 'Project required for file upload',
          description: 'Please select a Linked Project before uploading a file.',
          variant: 'error',
        });
        return;
      }
      if (selectedFile && values.projectId) {
        const fd = new FormData();
        fd.append('file', selectedFile);
        fd.append('projectId', String(values.projectId));
        if (values.title) fd.append('title', values.title.trim());
        if (values.category) fd.append('category', values.category);
        if (values.version) fd.append('version', values.version);
        if (values.visibilityScope) fd.append('visibilityScope', values.visibilityScope);
        if (values.description) fd.append('description', values.description);
        if (values.internalNotes) fd.append('internalNotes', values.internalNotes);
        await registerMutation.mutateAsync(fd);
      } else {
        await registerMutation.mutateAsync(values);
      }
      toast({
        title: selectedFile && values.projectId ? 'Document file uploaded' : 'Document metadata registered',
        description: `${values.title} added with ${getVisibilityScopeMeta(values.visibilityScope).label} scope.`,
        variant: 'success',
      });
      setSelectedFile(null);
      reset();
      setRegisterOpen(false);
    } catch (err) {
      if (err?.fieldErrors && typeof err.fieldErrors === 'object') {
        for (const [field, message] of Object.entries(err.fieldErrors)) {
          if (message) setError(field, { type: 'server', message: String(message) });
        }
      }
      toast({
        title: 'Unable to register document',
        description: err?.message || 'Check your inputs and try again.',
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

  const columns = [
    {
      key: 'title',
      header: 'Document / Deliverable',
      render: (row) => (
        <div className="space-y-0.5">
          <p className="font-semibold text-navy-950">{row.title}</p>
          <p className="text-xs text-ink-muted">
            {row.fileName}
            {row.version ? ` · ${row.version}` : ''}
            {row.fileSizeLabel ? ` · ${row.fileSizeLabel}` : ''}
          </p>
        </div>
      ),
    },
    {
      key: 'visibilityScope',
      header: 'Visibility Scope',
      render: (row) => {
        const meta = getVisibilityScopeMeta(row.visibilityScope);
        const isClientVisible = meta.value === 'CLIENT_VISIBLE';
        return (
          <Badge variant={meta.badgeVariant} icon={isClientVisible ? Eye : Lock}>
            {meta.label}
          </Badge>
        );
      },
    },
    {
      key: 'category',
      header: 'Category',
      render: (row) => <Badge variant="neutral">{getDocumentCategoryLabel(row.category)}</Badge>,
    },
    {
      key: 'projectName',
      header: 'Project',
      render: (row) =>
        row.projectId ? (
          <Link
            to={`/admin/projects/${row.projectId}`}
            className="text-sm font-medium text-brand-blue hover:underline"
          >
            {row.projectName || row.projectCode || row.projectId}
          </Link>
        ) : (
          <span className="text-sm text-ink-muted">{row.projectName || 'General'}</span>
        ),
    },
    {
      key: 'uploadedAt',
      header: 'Updated',
      render: (row) => (
        <div className="space-y-0.5 text-xs text-ink-muted">
          <p className="font-medium text-ink-primary">{formatProjectDate(row.uploadedAt)}</p>
          <p>{row.uploadedBy || 'Staff'}</p>
        </div>
      ),
    },
    {
      key: 'actions',
      header: 'Authorized Actions',
      render: (row) => {
        const canPreview = Boolean(row.capabilities?.canPreview);
        const canDownload = Boolean(row.capabilities?.canDownload);
        const canToggleVisibility = Boolean(row.capabilities?.canToggleVisibility);
        const nextVisibility =
          String(row.visibilityScope || '').toUpperCase() === 'CLIENT_VISIBLE'
            ? 'INTERNAL_ONLY'
            : 'CLIENT_VISIBLE';
        return (
          <div className="flex flex-wrap items-center gap-2">
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={!canPreview}
              onClick={() => setPreviewDoc(row)}
              aria-label={`Preview ${row.title}`}
            >
              <Eye className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Preview</span>
            </Button>
            <Button
              type="button"
              variant="primary"
              size="sm"
              disabled={!canDownload || downloadingId === row.id}
              onClick={() => handleDownload(row)}
              aria-label={`Download ${row.title}`}
            >
              <Download className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{downloadingId === row.id ? 'Preparing...' : 'Download'}</span>
            </Button>
            {canToggleVisibility ? (
              <Button
                type="button"
                variant="outline"
                size="sm"
                disabled={toggleVisibilityMutation.isPending}
                onClick={async () => {
                  try {
                    await toggleVisibilityMutation.mutateAsync({
                      id: row.id,
                      visibilityScope: nextVisibility,
                    });
                    toast({
                      title: 'Visibility updated',
                      description: `Moved to ${getVisibilityScopeMeta(nextVisibility).label}.`,
                      variant: 'success',
                    });
                  } catch (err) {
                    toast({
                      title: 'Unable to update visibility',
                      description: err?.message || 'Permission or validation error.',
                      variant: 'error',
                    });
                  }
                }}
              >
                {nextVisibility === 'CLIENT_VISIBLE' ? 'Share with Client' : 'Make Internal'}
              </Button>
            ) : null}
            <SuperAdminDeleteButton
              entityLabel="document"
              itemName={row.title || row.fileName}
              onConfirm={() => deleteDocumentMutation.mutateAsync(row.id)}
            />
          </div>
        );
      },
    },
  ];

  const isContractPending = documentsQuery.error?.code === 'API_CONTRACT_PENDING';

  return (
    <div className="space-y-6">
      <header className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div className="space-y-1">
          <div className="flex flex-wrap items-center gap-2">
            <Badge variant="internal">
              <FileText className="h-3 w-3" aria-hidden="true" />
              <span>Document Governance</span>
            </Badge>
          </div>
          <h1 className="type-page-title">Documents &amp; Deliverables</h1>
          <p className="text-sm text-ink-muted">
            Role-authorized library separating client-visible deliverables from internal-only staff
            documents.
          </p>
        </div>

        <Dialog open={registerOpen} onOpenChange={setRegisterOpen}>
          <DialogTrigger asChild>
            <Button variant="primary" size="sm" disabled={!canUploadMetadata}>
              <Plus className="h-4 w-4" aria-hidden="true" />
              <span>Register Document</span>
            </Button>
          </DialogTrigger>
          <DialogContent className="max-w-xl">
            <DialogHeader>
              <DialogTitle>Register Document Metadata</DialogTitle>
              <DialogDescription>
                Register a deliverable or internal staff document. Visibility boundaries are
                enforced by the backend.
              </DialogDescription>
            </DialogHeader>

            <form noValidate onSubmit={handleSubmit(onRegisterDocument)} className="space-y-4">
              <FormField id="lib-doc-upload-file" label="Upload File (Optional)">
                <Input
                  id="lib-doc-upload-file"
                  type="file"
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
                  id="lib-doc-title"
                  label="Document Title"
                  required
                  error={errors.title?.message}
                >
                  <Input placeholder="UAT Sign-off Package" {...register('title')} />
                </FormField>

                <FormField
                  id="lib-doc-filename"
                  label="File Name"
                  required
                  error={errors.fileName?.message}
                >
                  <Input placeholder="UAT_Signoff_v1.0.pdf" {...register('fileName')} />
                </FormField>

                <FormField
                  id="lib-doc-visibility"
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

                <FormField
                  id="lib-doc-category"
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
                  id="lib-doc-project"
                  label="Linked Project"
                  error={errors.projectId?.message}
                >
                  <Controller
                    control={control}
                    name="projectId"
                    render={({ field }) => (
                      <Select
                        value={field.value || 'NONE'}
                        onValueChange={(val) => field.onChange(val === 'NONE' ? '' : val)}
                      >
                        <SelectTrigger aria-label="Linked project">
                          <SelectValue placeholder="General / No project" />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="NONE">General / No project</SelectItem>
                          {projectOptions.map((prj) => (
                            <SelectItem key={prj.id} value={String(prj.id)}>
                              {prj.name}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    )}
                  />
                </FormField>

                <FormField
                  id="lib-doc-version"
                  label="Version"
                  required
                  error={errors.version?.message}
                >
                  <Input placeholder="v1.0" {...register('version')} />
                </FormField>
              </div>

              <FormField
                id="lib-doc-description"
                label="Document Summary"
                error={errors.description?.message}
              >
                <Textarea
                  rows={2}
                  placeholder="Summary of deliverable or reference content..."
                  {...register('description')}
                />
              </FormField>

              <FormField
                id="lib-doc-internal-notes"
                label="Internal Staff Notes (Never Client-Visible)"
                error={errors.internalNotes?.message}
              >
                <Textarea
                  rows={2}
                  placeholder="Internal staff caveats or review notes..."
                  {...register('internalNotes')}
                />
              </FormField>

              <DialogFooter>
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setRegisterOpen(false)}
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
      </header>

      {!documentsQuery.isLoading && !documentsQuery.isError ? (
        <section
          aria-label="Document visibility summary"
          className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3"
        >
          <Card>
            <CardHeader className="pb-2">
              <CardDescription className="flex items-center justify-between text-xs font-semibold font-mono">
                <span>Client-Visible Deliverables</span>
                <FileCheck2 className="h-4 w-4 text-brand-teal" aria-hidden="true" />
              </CardDescription>
              <CardTitle className="text-2xl">{clientVisibleItems.length}</CardTitle>
            </CardHeader>
            <CardContent>
              <Badge variant="success" icon={Eye}>
                Client-Visible
              </Badge>
            </CardContent>
          </Card>

          <Card className="border-navy-800/30 bg-surface-canvas">
            <CardHeader className="pb-2">
              <CardDescription className="flex items-center justify-between text-xs font-semibold font-mono">
                <span>Internal-Only Staff Documents</span>
                <Lock className="h-4 w-4 text-navy-800" aria-hidden="true" />
              </CardDescription>
              <CardTitle className="text-2xl">{internalOnlyItems.length}</CardTitle>
            </CardHeader>
            <CardContent>
              <Badge variant="internal" icon={Lock}>
                Internal Only
              </Badge>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="pb-2">
              <CardDescription className="flex items-center justify-between text-xs font-semibold font-mono">
                <span>Authorization Scope</span>
                <ShieldCheck className="h-4 w-4 text-brand-blue" aria-hidden="true" />
              </CardDescription>
              <CardTitle className="text-base">
                {canUploadMetadata ? 'Upload & Metadata Permitted' : 'Read-Only Library Access'}
              </CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-xs text-ink-muted">
                Preview and download actions follow per-document backend capabilities.
              </p>
            </CardContent>
          </Card>
        </section>
      ) : null}

      <div className="rounded-none border border-surface-border bg-surface-white p-4">
        <div className="grid gap-3 md:grid-cols-4">
          <div className="space-y-1.5">
            <Label htmlFor="documents-search">Search Documents</Label>
            <div className="relative">
              <Search
                className="pointer-events-none absolute left-3 top-3 h-4 w-4 text-ink-muted"
                aria-hidden="true"
              />
              <Input
                id="documents-search"
                type="search"
                value={search}
                onChange={(e) => {
                  setSearch(e.target.value);
                  setPage(1);
                }}
                placeholder="Search title, file name, project..."
                className="pl-9"
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="documents-visibility-filter">Visibility</Label>
            <Select
              value={visibilityFilter}
              onValueChange={(value) => {
                setVisibilityFilter(value);
                setPage(1);
              }}
            >
              <SelectTrigger id="documents-visibility-filter" aria-label="Filter by visibility">
                <SelectValue placeholder="All visibility scopes" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="ALL">All visibility scopes</SelectItem>
                {VISIBILITY_SCOPES.map((scope) => (
                  <SelectItem key={scope} value={scope}>
                    {getVisibilityScopeMeta(scope).label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="documents-category-filter">Category</Label>
            <Select
              value={categoryFilter}
              onValueChange={(value) => {
                setCategoryFilter(value);
                setPage(1);
              }}
            >
              <SelectTrigger id="documents-category-filter" aria-label="Filter by category">
                <SelectValue placeholder="All categories" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="ALL">All categories</SelectItem>
                {DOCUMENT_CATEGORIES.map((category) => (
                  <SelectItem key={category} value={category}>
                    {getDocumentCategoryLabel(category)}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="documents-project-filter">Project</Label>
            <Select
              value={projectFilter}
              onValueChange={(value) => {
                setProjectFilter(value);
                setPage(1);
              }}
            >
              <SelectTrigger id="documents-project-filter" aria-label="Filter by project">
                <SelectValue placeholder="All projects" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="ALL">All projects</SelectItem>
                {projectOptions.map((prj) => (
                  <SelectItem key={prj.id} value={prj.id}>
                    {prj.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </div>
      </div>

      {isContractPending ? (
        <ErrorState
          title="Documents API Contract Pending"
          description={documentsQuery.error?.message}
          onRetry={() => documentsQuery.refetch()}
        />
      ) : (
        <DataTable
          columns={columns}
          data={items}
          caption="Authorized Documents and Deliverables"
          isLoading={documentsQuery.isLoading}
          error={documentsQuery.error}
          onRetry={() => documentsQuery.refetch()}
          emptyTitle="No documents found"
          emptyDescription="Adjust your search or visibility filters, or register new document metadata."
        />
      )}

      {!documentsQuery.isLoading && !documentsQuery.isError && pagination.totalItems > 0 ? (
        <Pagination
          page={pagination.page}
          totalPages={pagination.totalPages}
          onPageChange={setPage}
        />
      ) : null}

      <Dialog open={Boolean(previewDoc)} onOpenChange={(open) => !open && setPreviewDoc(null)}>
        <DialogContent className="max-w-2xl">
          {previewDoc ? (
            <>
              <DialogHeader>
                <DialogTitle>{previewDoc.title}</DialogTitle>
                <DialogDescription>
                  {previewDoc.fileName} · {previewDoc.version || 'v1.0'} ·{' '}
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
                  <p className="font-semibold text-navy-950">Summary</p>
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
    </div>
  );
}
