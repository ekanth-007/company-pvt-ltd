import * as React from 'react';
import { Link } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { ExternalLink, FilePlus2, FileText, Loader2, Send } from 'lucide-react';
import { EmptyState } from '@/components/feedback/EmptyState';
import { ErrorState } from '@/components/feedback/ErrorState';
import { useToast } from '@/components/feedback/ToastProvider';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/Card';
import { Input } from '@/components/ui/Input';
import { Label } from '@/components/ui/Label';
import { Textarea } from '@/components/ui/Textarea';
import { useDocumentTitle } from '@/hooks/useDocumentTitle';
import { formatCurrencyDisplay, formatDate } from '@/lib/utils/formatters';
import { openAuthenticatedDownload } from '@/services/api/download';
import { http } from '@/services/api/http';

const STATUS_BADGE = Object.freeze({
  PENDING: { label: 'Pending Review', variant: 'warning' },
  UNDER_REVIEW: { label: 'Under Review', variant: 'info' },
  APPROVED: { label: 'Approved', variant: 'success' },
  REJECTED: { label: 'Declined', variant: 'danger' },
});

export function ClientProjectRequestsPage() {
  useDocumentTitle('Project Requests');
  const { toast } = useToast();
  const qc = useQueryClient();

  const [title, setTitle] = React.useState('');
  const [description, setDescription] = React.useState('');
  const [servicesText, setServicesText] = React.useState('Web Development, Backend API, UI/UX');
  const [budgetAmount, setBudgetAmount] = React.useState('');
  const [currency, setCurrency] = React.useState('INR');
  const [expectedDeadline, setExpectedDeadline] = React.useState('');
  const [refFile, setRefFile] = React.useState(null);

  const requestsQuery = useQuery({
    queryKey: ['client', 'project-requests'],
    queryFn: async () => {
      const { data } = await http.get('/client/project-requests', { params: { page: 1, pageSize: 50 } });
      return Array.isArray(data?.items) ? data.items : [];
    },
  });

  const submitMutation = useMutation({
    mutationFn: async () => {
      const requiredServices = servicesText
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean);
      const { data: created } = await http.post('/client/project-requests', {
        title: title.trim(),
        description: description.trim(),
        requiredServices,
        budgetAmount: budgetAmount ? Number(budgetAmount) : null,
        currency: currency || 'INR',
        expectedDeadline: expectedDeadline || null,
      });
      if (refFile && created?.id) {
        const fd = new FormData();
        fd.append('file', refFile);
        fd.append('title', refFile.name);
        try {
          await http.post(`/client/project-requests/${created.id}/documents`, fd, {
            headers: { 'Content-Type': 'multipart/form-data' },
          });
        } catch (uploadErr) {
          return {
            ...created,
            uploadWarning: uploadErr?.message || 'Request saved, but reference file upload failed.',
          };
        }
      }
      return created;
    },
    onSuccess: (created) => {
      setTitle('');
      setDescription('');
      setBudgetAmount('');
      setExpectedDeadline('');
      setRefFile(null);
      qc.invalidateQueries({ queryKey: ['client', 'project-requests'] });
      toast({
        title: created?.uploadWarning
          ? 'Project request submitted (file not attached)'
          : 'Project request submitted',
        description:
          created?.uploadWarning ||
          `Request ${created?.requestCode || ''} sent to admin for review.`,
        variant: created?.uploadWarning ? 'warning' : 'success',
      });
    },
    onError: (err) => {
      toast({
        title: 'Submission failed',
        description: err?.message || 'Could not submit project request.',
        variant: 'error',
      });
    },
  });

  if (requestsQuery.isError) {
    return (
      <ErrorState
        title="Unable to load project requests"
        description={requestsQuery.error?.message}
        onRetry={() => requestsQuery.refetch()}
      />
    );
  }

  const items = requestsQuery.data || [];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold text-ink-primary">Project Requests</h1>
        <p className="mt-1 text-sm text-ink-secondary">
          Submit new IT project proposals with scope requirements, budget, expected deadline, and reference documents.
        </p>
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base">
              <FilePlus2 className="h-4 w-4 text-brand-blue" />
              <span>Request a New Project</span>
            </CardTitle>
            <CardDescription>Admin will review and assign a Project Manager upon approval.</CardDescription>
          </CardHeader>
          <CardContent>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                submitMutation.mutate();
              }}
              className="space-y-3"
            >
              <div className="space-y-1">
                <Label htmlFor="cr-title">Project Title</Label>
                <Input
                  id="cr-title"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  required
                  placeholder="E-Commerce Website Development"
                />
              </div>
              <div className="space-y-1">
                <Label htmlFor="cr-desc">Requirements &amp; Scope Description</Label>
                <Textarea
                  id="cr-desc"
                  rows={4}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  required
                  minLength={10}
                  placeholder="User authentication, product management, shopping cart, order workflow, payment integration, admin dashboard..."
                />
              </div>
              <div className="space-y-1">
                <Label htmlFor="cr-services">Required Services (comma-separated)</Label>
                <Input
                  id="cr-services"
                  value={servicesText}
                  onChange={(e) => setServicesText(e.target.value)}
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1">
                  <Label htmlFor="cr-budget">Budget ({currency})</Label>
                  <Input
                    id="cr-budget"
                    type="number"
                    min="0"
                    step="1"
                    value={budgetAmount}
                    onChange={(e) => setBudgetAmount(e.target.value)}
                    placeholder="100000"
                  />
                </div>
                <div className="space-y-1">
                  <Label htmlFor="cr-currency">Currency</Label>
                  <Input id="cr-currency" value={currency} onChange={(e) => setCurrency(e.target.value)} />
                </div>
              </div>
              <div className="space-y-1">
                <Label htmlFor="cr-deadline">Expected Deadline</Label>
                <Input
                  id="cr-deadline"
                  type="date"
                  value={expectedDeadline}
                  onChange={(e) => setExpectedDeadline(e.target.value)}
                />
              </div>
              <div className="space-y-1">
                <Label htmlFor="cr-doc">Reference Document (Optional)</Label>
                <Input
                  id="cr-doc"
                  type="file"
                  onChange={(e) => setRefFile(e.target.files?.[0] || null)}
                />
              </div>
              <Button type="submit" disabled={submitMutation.isPending} className="w-full">
                {submitMutation.isPending ? (
                  <Loader2 className="mr-1.5 h-4 w-4 animate-spin" />
                ) : (
                  <Send className="mr-1.5 h-4 w-4" />
                )}
                Submit Project Request
              </Button>
            </form>
          </CardContent>
        </Card>

        <div className="space-y-4 lg:col-span-2">
          <h2 className="text-base font-semibold text-ink-primary">
            Submitted Requests ({items.length})
          </h2>
          {requestsQuery.isLoading ? (
            <Loader2 className="h-5 w-5 animate-spin" />
          ) : items.length === 0 ? (
            <EmptyState
              title="No project requests yet"
              description="Use the form on the left to submit your first project proposal."
            />
          ) : (
            items.map((req) => {
              const badge = STATUS_BADGE[req.status] || { label: req.status, variant: 'neutral' };
              return (
                <Card key={req.id}>
                  <CardHeader className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between">
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <Badge variant="neutral" className="font-mono text-xs">{req.requestCode}</Badge>
                        <Badge variant={badge.variant}>{badge.label}</Badge>
                      </div>
                      <CardTitle className="mt-2 text-base">{req.title}</CardTitle>
                      <CardDescription>
                        Submitted {formatDate(req.createdAt)}
                        {req.budgetAmount != null && ` • Budget: ${formatCurrencyDisplay(req.budgetAmount, req.currency)}`}
                        {req.expectedDeadline && ` • Deadline: ${formatDate(req.expectedDeadline)}`}
                      </CardDescription>
                    </div>
                    {req.createdProjectId && (
                      <Button asChild size="sm" variant="outline">
                        <Link to={`/client/projects/${req.createdProjectId}`}>
                          <ExternalLink className="mr-1.5 h-3.5 w-3.5" />
                          View Project ({req.createdProjectCode})
                        </Link>
                      </Button>
                    )}
                  </CardHeader>
                  <CardContent className="space-y-2 border-t border-surface-border pt-3 text-sm">
                    <p className="whitespace-pre-wrap text-ink-secondary">{req.description}</p>
                    {Array.isArray(req.referenceDocuments) && req.referenceDocuments.length > 0 && (
                      <div className="flex flex-wrap gap-2 pt-1">
                        {req.referenceDocuments.map((d) => (
                          <button
                            key={d.id}
                            type="button"
                            onClick={() => openAuthenticatedDownload(d.downloadUrl || `/api/documents/${d.id}/download`, d.fileName || d.title || 'document')}
                            className="inline-flex items-center gap-1 rounded border border-surface-border bg-surface-white px-2 py-0.5 text-xs text-brand-blue hover:bg-surface-canvas"
                          >
                            <FileText className="h-3 w-3" />
                            <span>{d.fileName || d.title}</span>
                          </button>
                        ))}
                      </div>
                    )}
                    {req.reviewNotes && (
                      <p className="rounded bg-surface-subtle p-2 text-xs text-ink-muted">
                        Admin Note: {req.reviewNotes}
                      </p>
                    )}
                  </CardContent>
                </Card>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
}
