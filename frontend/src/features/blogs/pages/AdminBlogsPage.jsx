import * as React from 'react';
import { Link } from 'react-router-dom';
import {
  Archive,
  BookOpen,
  CheckCircle2,
  ExternalLink,
  FileEdit,
  Loader2,
  Plus,
  Search,
  Send,
  Trash2,
} from 'lucide-react';
import { Alert } from '@/components/feedback/Alert';
import { ErrorState } from '@/components/feedback/ErrorState';
import { useToast } from '@/components/feedback/ToastProvider';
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
import { BlogEditorDialog } from '@/features/blogs/components/BlogEditorDialog';
import {
  useAdminBlogs,
  useCreateBlogMutation,
  useDeleteBlogMutation,
  useUpdateBlogMutation,
  useUpdateBlogStatusMutation,
} from '@/features/blogs/hooks/useBlogQueries';
import {
  BLOG_POST_STATUSES,
  DEFAULT_BLOG_CATEGORIES,
  getBlogStatusMeta,
} from '@/features/blogs/schemas/blogSchemas';
import { DEFAULT_BLOGS_PAGE_SIZE } from '@/features/blogs/services/blogService';
import { useDocumentTitle } from '@/hooks/useDocumentTitle';
import { formatDate } from '@/lib/utils/formatters';

const selectClassName =
  'flex h-10 w-full rounded-md border border-surface-border bg-surface-white px-3 py-2 text-sm text-ink-primary transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-blue focus-visible:ring-offset-2 sm:w-44';

export function AdminBlogsPage() {
  useDocumentTitle('Blogs & Articles');
  const { toast } = useToast();

  const [search, setSearch] = React.useState('');
  const [statusFilter, setStatusFilter] = React.useState('ALL');
  const [categoryFilter, setCategoryFilter] = React.useState('ALL');
  const [page, setPage] = React.useState(1);

  const [editorOpen, setEditorOpen] = React.useState(false);
  const [editingPost, setEditingPost] = React.useState(null);
  const [deletingPost, setDeletingPost] = React.useState(null);

  const blogsQuery = useAdminBlogs({
    search,
    status: statusFilter,
    category: categoryFilter,
    page,
    pageSize: DEFAULT_BLOGS_PAGE_SIZE,
  });

  const createMutation = useCreateBlogMutation({
    onSuccess: (res) => {
      toast({
        title: 'Blog article created',
        description: res.item?.title
          ? `"${res.item.title}" saved (${res.item.status}).`
          : res.message,
        variant: 'success',
      });
      setEditorOpen(false);
      setEditingPost(null);
    },
  });

  const updateMutation = useUpdateBlogMutation({
    onSuccess: (res) => {
      toast({
        title: 'Blog article updated',
        description: res.item?.title ? `"${res.item.title}" updated.` : res.message,
        variant: 'success',
      });
      setEditorOpen(false);
      setEditingPost(null);
    },
  });

  const statusMutation = useUpdateBlogStatusMutation({
    onSuccess: (res) => {
      toast({
        title: 'Publication status updated',
        description: `"${res.item?.title || 'Article'}" is now ${res.item?.status || 'updated'}.`,
        variant: 'success',
      });
    },
    onError: (err) => {
      toast({
        title: 'Unable to update status',
        description: err?.message || 'Status update failed.',
        variant: 'error',
      });
    },
  });

  const deleteMutation = useDeleteBlogMutation({
    onSuccess: (res) => {
      toast({
        title: 'Blog article deleted',
        description: res.message,
        variant: 'info',
      });
      setDeletingPost(null);
    },
    onError: (err) => {
      toast({
        title: 'Unable to delete blog',
        description: err?.message || 'Deletion failed.',
        variant: 'error',
      });
    },
  });

  const summary = blogsQuery.data?.summary || { total: 0, published: 0, draft: 0, archived: 0 };
  const capabilities = blogsQuery.data?.capabilities || {};
  const canCreate = capabilities.canCreate !== false;
  const canEdit = capabilities.canEdit !== false;
  const canDelete = capabilities.canDelete !== false;

  const handleOpenCreate = () => {
    createMutation.reset();
    updateMutation.reset();
    setEditingPost(null);
    setEditorOpen(true);
  };

  const handleOpenEdit = (post) => {
    createMutation.reset();
    updateMutation.reset();
    setEditingPost(post);
    setEditorOpen(true);
  };

  const handleSave = async (payload) => {
    if (editingPost?.id) {
      await updateMutation.mutateAsync({ id: editingPost.id, payload });
    } else {
      await createMutation.mutateAsync(payload);
    }
  };

  const columns = [
    {
      key: 'title',
      header: 'Article',
      render: (row) => (
        <div className="space-y-0.5">
          <p className="font-semibold text-navy-950">{row.title}</p>
          <p className="text-xs text-ink-muted">/{row.slug}</p>
        </div>
      ),
    },
    {
      key: 'category',
      header: 'Category',
      render: (row) => <Badge variant="neutral">{row.category}</Badge>,
    },
    {
      key: 'authorRole',
      header: 'Author & Read Time',
      render: (row) => (
        <div className="space-y-0.5 text-xs">
          <p className="font-medium text-ink-primary">{row.authorRole}</p>
          <p className="text-ink-muted">
            {row.readTime} · {row.publishedLabel || row.publishedAt}
          </p>
        </div>
      ),
    },
    {
      key: 'status',
      header: 'Status',
      render: (row) => {
        const meta = getBlogStatusMeta(row.status);
        return <Badge variant={meta.variant}>{meta.label}</Badge>;
      },
    },
    {
      key: 'updatedAt',
      header: 'Updated',
      render: (row) => (
        <span className="text-xs text-ink-muted">{formatDate(row.updatedAt)}</span>
      ),
    },
    {
      key: 'actions',
      header: 'Actions',
      render: (row) => (
        <div className="flex flex-wrap items-center gap-1.5">
          {row.status === 'PUBLISHED' ? (
            <Button asChild variant="ghost" size="sm">
              <Link to={`/blog/${row.slug}`} target="_blank" rel="noopener noreferrer">
                <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                <span>View Live</span>
              </Link>
            </Button>
          ) : null}

          {canEdit ? (
            <>
              <Button
                type="button"
                variant="outline"
                size="sm"
                disabled={statusMutation.isPending}
                onClick={() =>
                  statusMutation.mutate({
                    id: row.id,
                    status: row.status === 'PUBLISHED' ? 'DRAFT' : 'PUBLISHED',
                  })
                }
              >
                {row.status === 'PUBLISHED' ? (
                  <>
                    <Archive className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Unpublish</span>
                  </>
                ) : (
                  <>
                    <Send className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Publish</span>
                  </>
                )}
              </Button>
              <Button type="button" variant="ghost" size="sm" onClick={() => handleOpenEdit(row)}>
                <FileEdit className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Edit</span>
              </Button>
            </>
          ) : null}

          {canDelete ? (
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={() => setDeletingPost(row)}
              aria-label={`Delete ${row.title}`}
            >
              <Trash2 className="h-3.5 w-3.5 text-status-danger" aria-hidden="true" />
              <span>Delete</span>
            </Button>
          ) : null}
        </div>
      ),
    },
  ];

  return (
    <div className="space-y-6">
      <Breadcrumbs
        items={[
          { label: 'Dashboard', to: '/admin' },
          { label: 'Blogs & Articles' },
        ]}
      />

      <div className="flex flex-col gap-3 rounded-none border border-surface-border border-t-2 border-t-navy-950 bg-surface-white p-5 sm:p-6">
        <div className="flex flex-wrap items-center gap-2">
          <Badge variant="internal" icon={BookOpen}>
            Editorial CMS
          </Badge>
          <Badge variant="success" icon={CheckCircle2}>
            Connected to Public /blog
          </Badge>
        </div>

        <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
          <div className="space-y-1">
            <h1 className="text-2xl font-bold tracking-tight text-navy-950">Blogs &amp; Articles</h1>
            <p className="text-sm text-ink-muted">
              Create, edit, publish, and organize engineering articles displayed on the public
              website blog.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <Button asChild variant="outline">
              <Link to="/blog" target="_blank" rel="noopener noreferrer">
                <ExternalLink className="h-4 w-4" aria-hidden="true" />
                <span>Open Public Blog</span>
              </Link>
            </Button>
            {canCreate ? (
              <Button type="button" variant="primary" onClick={handleOpenCreate}>
                <Plus className="h-4 w-4" aria-hidden="true" />
                <span>Add Blog Post</span>
              </Button>
            ) : null}
          </div>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <Card>
          <CardHeader className="pb-2">
            <CardDescription>Total Articles</CardDescription>
            <CardTitle className="text-2xl text-navy-950">{summary.total}</CardTitle>
          </CardHeader>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardDescription>Published Live</CardDescription>
            <CardTitle className="text-2xl text-status-success">{summary.published}</CardTitle>
          </CardHeader>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardDescription>Drafts</CardDescription>
            <CardTitle className="text-2xl text-status-warning">{summary.draft}</CardTitle>
          </CardHeader>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardDescription>Archived</CardDescription>
            <CardTitle className="text-2xl text-ink-muted">{summary.archived}</CardTitle>
          </CardHeader>
        </Card>
      </div>

      <Card>
        <CardHeader className="gap-3 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <CardTitle className="text-base">Blog Directory</CardTitle>
            <CardDescription>
              Published posts appear immediately on <code>/blog</code> and <code>/blog/:slug</code>.
            </CardDescription>
          </div>
          <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
            <div className="relative">
              <Label htmlFor="admin-blogs-search" className="sr-only">
                Search blog articles
              </Label>
              <Search
                className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-muted"
                aria-hidden="true"
              />
              <Input
                id="admin-blogs-search"
                value={search}
                onChange={(e) => {
                  setSearch(e.target.value);
                  setPage(1);
                }}
                placeholder="Search title, slug, author..."
                className="pl-9 sm:w-56"
              />
            </div>

            <select
              aria-label="Filter by status"
              value={statusFilter}
              onChange={(e) => {
                setStatusFilter(e.target.value);
                setPage(1);
              }}
              className={selectClassName}
            >
              <option value="ALL">All Statuses</option>
              {BLOG_POST_STATUSES.map((opt) => (
                <option key={opt} value={opt}>
                  {getBlogStatusMeta(opt).label}
                </option>
              ))}
            </select>

            <select
              aria-label="Filter by category"
              value={categoryFilter}
              onChange={(e) => {
                setCategoryFilter(e.target.value);
                setPage(1);
              }}
              className={selectClassName}
            >
              <option value="ALL">All Categories</option>
              {DEFAULT_BLOG_CATEGORIES.map((cat) => (
                <option key={cat} value={cat}>
                  {cat}
                </option>
              ))}
            </select>
          </div>
        </CardHeader>
        <CardContent className="space-y-4">
          {blogsQuery.error ? (
            <ErrorState
              title="Unable to load blog articles"
              description={blogsQuery.error?.message || 'An error occurred while loading blogs.'}
              onRetry={() => blogsQuery.refetch()}
            />
          ) : (
            <>
              <DataTable
                columns={columns}
                data={blogsQuery.data?.items || []}
                caption="Admin blog articles"
                isLoading={blogsQuery.isLoading}
                emptyTitle="No blog articles found"
                emptyDescription="Create a new blog article or clear your search/status filters."
              />
              {blogsQuery.data?.pagination ? (
                <Pagination
                  page={blogsQuery.data.pagination.page}
                  totalPages={blogsQuery.data.pagination.totalPages}
                  onPageChange={setPage}
                />
              ) : null}
            </>
          )}
        </CardContent>
      </Card>

      <BlogEditorDialog
        open={editorOpen}
        onOpenChange={(next) => {
          setEditorOpen(next);
          if (!next) setEditingPost(null);
        }}
        initialPost={editingPost}
        isPending={createMutation.isPending || updateMutation.isPending}
        serverError={editingPost ? updateMutation.error : createMutation.error}
        onSave={handleSave}
      />

      <Dialog
        open={Boolean(deletingPost)}
        onOpenChange={(next) => !deleteMutation.isPending && !next && setDeletingPost(null)}
      >
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Delete Blog Article</DialogTitle>
            <DialogDescription>
              Are you sure you want to delete{' '}
              <strong className="text-navy-950">{deletingPost?.title}</strong>? It will be removed
              from the public blog immediately.
            </DialogDescription>
          </DialogHeader>
          {deleteMutation.error ? (
            <Alert variant="error" title="Deletion error">
              {deleteMutation.error?.message || 'Unable to delete blog post.'}
            </Alert>
          ) : null}
          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={() => setDeletingPost(null)}
              disabled={deleteMutation.isPending}
            >
              Cancel
            </Button>
            <Button
              type="button"
              variant="primary"
              disabled={deleteMutation.isPending}
              onClick={() => deletingPost && deleteMutation.mutate(deletingPost.id)}
            >
              {deleteMutation.isPending ? (
                <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
              ) : (
                <Trash2 className="h-4 w-4" aria-hidden="true" />
              )}
              <span>Delete Article</span>
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
