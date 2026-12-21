import * as React from 'react';
import { Link } from 'react-router-dom';
import { Download, Eye, FileCheck2, Lock, Search } from 'lucide-react';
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
import { Input } from '@/components/ui/Input';
import { Label } from '@/components/ui/Label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/Select';
import { openAuthenticatedDownload } from '@/services/api/download';
import { ClientBoundaryNotice } from '@/features/clientPortal/components/ClientBoundaryNotice';
import { useClientDocuments } from '@/features/clientPortal/hooks/useClientPortalQueries';
import {
  API_CONTRACT_PENDING_CODE,
  CLIENT_DOCUMENT_CATEGORIES,
  DEFAULT_CLIENT_PAGE_SIZE,
  requestClientDocumentDownload,
} from '@/features/clientPortal/services/clientPortalService';
import {
  formatProjectDate,
  getDocumentCategoryLabel,
} from '@/features/projects/constants/projectVocabulary';
import { useDocumentTitle } from '@/hooks/useDocumentTitle';

/**
 * Client Shared Deliverables & Documents page (`/client/documents`).
 * Displays only documents and deliverables explicitly shared for client access,
 * with capability-gated preview and download actions.
 */
export function ClientDocumentsPage() {
  useDocumentTitle('Shared Deliverables');
  const { toast } = useToast();

  const [organizationId, setOrganizationId] = React.useState('ALL');
  const [projectId, setProjectId] = React.useState('ALL');
  const [category, setCategory] = React.useState('ALL');
  const [search, setSearch] = React.useState('');
  const [page, setPage] = React.useState(1);
  const [previewDoc, setPreviewDoc] = React.useState(null);

  const docsQuery = useClientDocuments({
    organizationId,
    projectId,
    category,
    search,
    page,
    pageSize: DEFAULT_CLIENT_PAGE_SIZE,
  });

  const data = docsQuery.data;
  const documents = data?.items || [];
  const organizations = data?.filters?.organizations || [];
  const projects = data?.filters?.projects || [];
  const pagination = data?.pagination || {
    page: 1,
    pageSize: DEFAULT_CLIENT_PAGE_SIZE,
    totalItems: 0,
    totalPages: 1,
  };
  const isContractPending = docsQuery.error?.code === API_CONTRACT_PENDING_CODE;

  const handleDownload = async (doc) => {
    try {
      const result = await requestClientDocumentDownload(doc);
      if (result.downloadUrl) {
        await openAuthenticatedDownload(result.downloadUrl, result.fileName || doc.fileName);
        return;
      }
      toast({
        title: 'Download authorized',
        description: `${doc.fileName} is authorized; binary download URLs are provided by the backend storage service.`,
        variant: 'info',
      });
    } catch (err) {
      toast({
        title: 'Download restricted',
        description: err?.message || 'Unable to download this document.',
        variant: 'error',
      });
    }
  };

  const columns = [
    {
      key: 'title',
      header: 'Deliverable',
      render: (row) => (
        <div className="space-y-0.5">
          <p className="font-semibold text-navy-950">{row.title}</p>
          <p className="text-xs text-ink-muted">
            {row.fileName} · {row.version || 'v1.0'}
          </p>
        </div>
      ),
    },
    {
      key: 'projectName',
      header: 'Project',
      render: (row) => (
        <span className="text-sm text-ink-primary">{row.projectName || 'General'}</span>
      ),
    },
    {
      key: 'category',
      header: 'Category',
      render: (row) => <Badge variant="neutral">{getDocumentCategoryLabel(row.category)}</Badge>,
    },
    {
      key: 'sharedAt',
      header: 'Shared',
      render: (row) => (
        <span className="text-xs text-ink-muted">{formatProjectDate(row.sharedAt)}</span>
      ),
    },
    {
      key: 'actions',
      header: 'Actions',
      render: (row) => (
        <div className="flex flex-wrap items-center gap-2">
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => setPreviewDoc(row)}
            disabled={row.capabilities?.canPreview === false}
            aria-label={`Preview ${row.title}`}
          >
            <Eye className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Preview</span>
          </Button>
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={() => handleDownload(row)}
            disabled={!row.capabilities?.canDownload}
            aria-label={
              row.capabilities?.canDownload
                ? `Download ${row.title}`
                : `Download restricted for ${row.title}`
            }
          >
            {row.capabilities?.canDownload ? (
              <Download className="h-3.5 w-3.5" aria-hidden="true" />
            ) : (
              <Lock className="h-3.5 w-3.5" aria-hidden="true" />
            )}
            <span>Download</span>
          </Button>
        </div>
      ),
    },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 rounded-none border border-surface-border border-t-2 border-t-navy-950 bg-surface-white p-5 sm:flex-row sm:items-center sm:justify-between sm:p-6">
        <div className="space-y-1.5">
          <div className="flex flex-wrap items-center gap-2">
            <Badge variant="success" icon={FileCheck2}>
              Client-Visible Workspace
            </Badge>
            <Badge variant="neutral">Shared Deliverables</Badge>
          </div>
          <h1 className="type-page-title">Shared Deliverables &amp; Documents</h1>
          <p className="max-w-2xl text-sm text-ink-muted">
            Review deliverables, architecture briefs, test summaries, and contracts explicitly
            shared for client access.
          </p>
        </div>

        <Button variant="outline" size="sm" asChild>
          <Link to="/client">Back to Dashboard</Link>
        </Button>
      </div>

      <ClientBoundaryNotice />

      <Card>
        <CardHeader className="pb-4">
          <CardTitle className="text-base">Document Filters</CardTitle>
          <CardDescription>
            Filter shared deliverables by title, category, organization, or project.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 gap-4 md:grid-cols-4">
            <div className="space-y-1.5 md:col-span-2">
              <Label htmlFor="client-documents-search">Search Deliverables</Label>
              <div className="relative">
                <Search
                  className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-muted"
                  aria-hidden="true"
                />
                <Input
                  id="client-documents-search"
                  type="search"
                  placeholder="Search by document title, filename, or project..."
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
              <Label htmlFor="client-documents-category">Category</Label>
              <Select
                value={category}
                onValueChange={(value) => {
                  setCategory(value);
                  setPage(1);
                }}
              >
                <SelectTrigger id="client-documents-category" aria-label="Filter by category">
                  <SelectValue placeholder="All categories" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="ALL">All categories</SelectItem>
                  {CLIENT_DOCUMENT_CATEGORIES.map((item) => (
                    <SelectItem key={item} value={item}>
                      {getDocumentCategoryLabel(item)}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="client-documents-project">Project</Label>
              <Select
                value={projectId}
                onValueChange={(value) => {
                  setProjectId(value);
                  setPage(1);
                }}
              >
                <SelectTrigger id="client-documents-project" aria-label="Filter by project">
                  <SelectValue placeholder="All projects" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="ALL">All projects</SelectItem>
                  {projects.map((proj) => (
                    <SelectItem key={proj.id} value={proj.id}>
                      {proj.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>

          {organizations.length > 1 ? (
            <div className="mt-4 max-w-xs space-y-1.5">
              <Label htmlFor="client-documents-org">Organization</Label>
              <Select
                value={organizationId}
                onValueChange={(value) => {
                  setOrganizationId(value);
                  setPage(1);
                }}
              >
                <SelectTrigger id="client-documents-org" aria-label="Filter by organization">
                  <SelectValue placeholder="All organizations" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="ALL">All organizations</SelectItem>
                  {organizations.map((org) => (
                    <SelectItem key={org.id} value={org.id}>
                      {org.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          ) : null}

          {search || category !== 'ALL' || projectId !== 'ALL' || organizationId !== 'ALL' ? (
            <div className="mt-4 flex justify-end">
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={() => {
                  setOrganizationId('ALL');
                  setProjectId('ALL');
                  setCategory('ALL');
                  setSearch('');
                  setPage(1);
                }}
              >
                Clear filters
              </Button>
            </div>
          ) : null}
        </CardContent>
      </Card>

      {isContractPending ? (
        <ErrorState
          title="Client Documents API Contract Pending"
          description={docsQuery.error.message}
          onRetry={() => docsQuery.refetch()}
        />
      ) : (
        <div className="space-y-4">
          <DataTable
            columns={columns}
            data={documents}
            caption="Client-visible shared deliverables"
            isLoading={docsQuery.isLoading}
            error={docsQuery.error}
            onRetry={() => docsQuery.refetch()}
            emptyTitle="No shared deliverables found"
            emptyDescription="No client-visible documents matched your current filters."
          />

          {!docsQuery.isLoading && !docsQuery.error && documents.length > 0 ? (
            <Pagination
              page={pagination.page}
              totalPages={pagination.totalPages}
              onPageChange={(nextPage) => setPage(nextPage)}
            />
          ) : null}
        </div>
      )}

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
                  <dt className="text-ink-muted">Project</dt>
                  <dd className="font-semibold text-navy-950">{previewDoc.projectName}</dd>
                </div>
                <div>
                  <dt className="text-ink-muted">Shared By</dt>
                  <dd className="font-semibold text-navy-950">{previewDoc.sharedBy}</dd>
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
              {!previewDoc.capabilities?.canDownload ? (
                <Alert variant="info" title="Preview-Only Access">
                  Download is disabled for this deliverable under backend sharing permissions.
                </Alert>
              ) : null}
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
