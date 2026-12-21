import * as React from 'react';
import { Link } from 'react-router-dom';
import { Download, Eye, FileText, Lock, Search } from 'lucide-react';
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
import { useEmployeeDocuments } from '@/features/employee/hooks/useEmployeeQueries';
import {
  API_CONTRACT_PENDING_CODE,
  DEFAULT_EMPLOYEE_PAGE_SIZE,
} from '@/features/employee/services/employeeService';
import {
  formatProjectDate,
  getDocumentCategoryLabel,
} from '@/features/projects/constants/projectVocabulary';
import { useDocumentTitle } from '@/hooks/useDocumentTitle';

const DOCUMENT_CATEGORIES = Object.freeze([
  'ARCHITECTURE',
  'DELIVERABLE',
  'GUIDELINE',
  'TEST_REPORT',
  'INTERNAL_RUNBOOK',
]);

/**
 * Employee Authorized Documents page (`/employee/documents`).
 * Displays only backend-authorized documents matching the employee's permissions.
 */
export function EmployeeDocumentsPage() {
  useDocumentTitle('Documents');
  const { toast } = useToast();

  const [search, setSearch] = React.useState('');
  const [category, setCategory] = React.useState('ALL');
  const [projectId, setProjectId] = React.useState('ALL');
  const [page, setPage] = React.useState(1);
  const [previewDoc, setPreviewDoc] = React.useState(null);

  const docsQuery = useEmployeeDocuments({
    search,
    category,
    projectId,
    page,
    pageSize: DEFAULT_EMPLOYEE_PAGE_SIZE,
  });

  const data = docsQuery.data;
  const documents = data?.items || [];
  const projects = data?.filters?.projects || [];
  const pagination = data?.pagination || {
    page: 1,
    pageSize: DEFAULT_EMPLOYEE_PAGE_SIZE,
    totalItems: 0,
    totalPages: 1,
  };
  const isContractPending = docsQuery.error?.code === API_CONTRACT_PENDING_CODE;

  const handleDownload = async (doc) => {
    if (!doc?.capabilities?.canDownload) return;
    if (doc.downloadUrl) {
      try {
        await openAuthenticatedDownload(doc.downloadUrl, doc.fileName);
      } catch (err) {
        toast({
          title: 'Download failed',
          description: err?.message || 'Unable to download this document.',
          variant: 'error',
        });
      }
      return;
    }
    toast({
      title: 'Download authorized',
      description: `${doc.fileName} is authorized; binary download URLs are provided by the backend storage service.`,
      variant: 'info',
    });
  };

  const columns = [
    {
      key: 'title',
      header: 'Document',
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
      key: 'uploadedAt',
      header: 'Updated',
      render: (row) => (
        <span className="text-xs text-ink-muted">{formatProjectDate(row.uploadedAt)}</span>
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
                : `Download disabled for ${row.title}`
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
            <Badge variant="info" icon={FileText}>
              Employee Workspace
            </Badge>
            <Badge variant="neutral">Permission-Scoped</Badge>
          </div>
          <h1 className="type-page-title">Documents</h1>
          <p className="max-w-2xl text-sm text-ink-muted">
            Project guidelines, architecture references, and deliverables authorized for your
            employee permissions.
          </p>
        </div>

        <Button variant="outline" size="sm" asChild>
          <Link to="/employee">Back to Dashboard</Link>
        </Button>
      </div>

      <Card>
        <CardHeader className="pb-4">
          <CardTitle className="text-base">Document Filters</CardTitle>
          <CardDescription>
            Filter authorized documents by title, category, or project.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 gap-4 md:grid-cols-4">
            <div className="space-y-1.5 md:col-span-2">
              <Label htmlFor="employee-documents-search">Search Documents</Label>
              <div className="relative">
                <Search
                  className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-muted"
                  aria-hidden="true"
                />
                <Input
                  id="employee-documents-search"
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
              <Label htmlFor="employee-documents-category">Category</Label>
              <Select
                value={category}
                onValueChange={(value) => {
                  setCategory(value);
                  setPage(1);
                }}
              >
                <SelectTrigger id="employee-documents-category" aria-label="Filter by category">
                  <SelectValue placeholder="All categories" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="ALL">All categories</SelectItem>
                  {DOCUMENT_CATEGORIES.map((item) => (
                    <SelectItem key={item} value={item}>
                      {getDocumentCategoryLabel(item)}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="employee-documents-project">Project</Label>
              <Select
                value={projectId}
                onValueChange={(value) => {
                  setProjectId(value);
                  setPage(1);
                }}
              >
                <SelectTrigger id="employee-documents-project" aria-label="Filter by project">
                  <SelectValue placeholder="All projects" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="ALL">All projects</SelectItem>
                  {projects.map((proj) => (
                    <SelectItem key={proj.id} value={String(proj.id)}>
                      {proj.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>

          {search || category !== 'ALL' || projectId !== 'ALL' ? (
            <div className="mt-4 flex justify-end">
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={() => {
                  setSearch('');
                  setCategory('ALL');
                  setProjectId('ALL');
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
          title="Employee Documents API Contract Pending"
          description={docsQuery.error.message}
          onRetry={() => docsQuery.refetch()}
        />
      ) : (
        <div className="space-y-4">
          <DataTable
            columns={columns}
            data={documents}
            caption="Authorized employee documents"
            isLoading={docsQuery.isLoading}
            error={docsQuery.error}
            onRetry={() => docsQuery.refetch()}
            emptyTitle="No authorized documents found"
            emptyDescription="No documents matched your current search or category filters."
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

      <Dialog
        open={Boolean(previewDoc)}
        onOpenChange={(open) => {
          if (!open) setPreviewDoc(null);
        }}
      >
        <DialogContent closeLabel="Close document preview">
          <DialogHeader>
            <DialogTitle>{previewDoc?.title || 'Document Preview'}</DialogTitle>
            <DialogDescription>
              {previewDoc?.fileName} · {previewDoc?.version || 'v1.0'}
            </DialogDescription>
          </DialogHeader>

          {previewDoc ? (
            <div className="space-y-3 text-sm">
              <div className="flex flex-wrap gap-2">
                <Badge variant="neutral">{getDocumentCategoryLabel(previewDoc.category)}</Badge>
                <Badge variant="info">{previewDoc.accessScope || 'EMPLOYEE_AUTHORIZED'}</Badge>
              </div>
              <p className="leading-relaxed text-ink-primary">
                {previewDoc.description || 'No description provided.'}
              </p>
              <dl className="grid grid-cols-2 gap-3 rounded-none border border-surface-border bg-surface-canvas/60 p-3 text-xs">
                <div>
                  <dt className="text-ink-muted">Project</dt>
                  <dd className="font-semibold text-navy-950">{previewDoc.projectName || '—'}</dd>
                </div>
                <div>
                  <dt className="text-ink-muted">Uploaded By</dt>
                  <dd className="font-semibold text-navy-950">{previewDoc.uploadedBy || '—'}</dd>
                </div>
                <div>
                  <dt className="text-ink-muted">File Size</dt>
                  <dd className="font-semibold text-navy-950">{previewDoc.fileSizeLabel || '—'}</dd>
                </div>
                <div>
                  <dt className="text-ink-muted">Uploaded On</dt>
                  <dd className="font-semibold text-navy-950">
                    {formatProjectDate(previewDoc.uploadedAt)}
                  </dd>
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
