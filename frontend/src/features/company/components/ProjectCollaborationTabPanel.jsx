import * as React from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { CheckCircle2, Loader2, MessageSquare, PlusCircle, Send } from 'lucide-react';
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
import { useStaffUsersSelection } from '@/features/company/hooks/useCompanyWorkflow';
import { formatDateTime } from '@/lib/utils/formatters';
import { http } from '@/services/api/http';

const FEEDBACK_BADGE = Object.freeze({
  OPEN: 'warning',
  IN_PROGRESS: 'info',
  RESOLVED: 'success',
  DISMISSED: 'neutral',
});

export function ProjectCollaborationTabPanel({ projectId }) {
  const { toast } = useToast();
  const qc = useQueryClient();

  const [msgBody, setMsgBody] = React.useState('');
  const [selectedFeedback, setSelectedFeedback] = React.useState(null);
  const [revTitle, setRevTitle] = React.useState('');
  const [revDesc, setRevDesc] = React.useState('');
  const [revAssigneeId, setRevAssigneeId] = React.useState('');
  const [revPriority, setRevPriority] = React.useState('HIGH');
  const [revDueDate, setRevDueDate] = React.useState('');
  const [resolutionNote, setResolutionNote] = React.useState('');

  const messagesQuery = useQuery({
    queryKey: ['projects', 'messages', projectId],
    queryFn: async () => {
      const { data } = await http.get(`/projects/${projectId}/messages`);
      return Array.isArray(data) ? data : [];
    },
    enabled: Boolean(projectId),
  });

  const feedbackQuery = useQuery({
    queryKey: ['projects', 'feedback', projectId],
    queryFn: async () => {
      const { data } = await http.get(`/projects/${projectId}/feedback`);
      return Array.isArray(data) ? data : [];
    },
    enabled: Boolean(projectId),
  });

  const staffQuery = useStaffUsersSelection(Boolean(selectedFeedback));
  const employeeOptions = React.useMemo(
    () => (staffQuery.data || []).filter((u) => ['EMPLOYEE', 'DEVELOPER'].includes(String(u.role || '').toUpperCase())),
    [staffQuery.data]
  );

  const sendMsgMutation = useMutation({
    mutationFn: async (body) => {
      const { data } = await http.post(`/projects/${projectId}/messages`, {
        body,
        visibilityScope: 'CLIENT_VISIBLE',
      });
      return data;
    },
    onSuccess: () => {
      setMsgBody('');
      qc.invalidateQueries({ queryKey: ['projects', 'messages', projectId] });
      toast({ title: 'Message sent to client thread', variant: 'success' });
    },
    onError: (err) => {
      toast({ title: 'Failed to send message', description: err?.message, variant: 'error' });
    },
  });

  const resolveMutation = useMutation({
    mutationFn: async ({ feedbackId, payload }) => {
      const { data } = await http.post(`/projects/feedback/${feedbackId}/resolve`, payload);
      return data;
    },
    onSuccess: () => {
      setSelectedFeedback(null);
      qc.invalidateQueries({ queryKey: ['projects', 'feedback', projectId] });
      qc.invalidateQueries({ queryKey: ['tasks'] });
      toast({ title: 'Feedback updated', variant: 'success' });
    },
    onError: (err) => {
      toast({ title: 'Update failed', description: err?.message, variant: 'error' });
    },
  });

  const openRevisionDialog = (fb) => {
    setSelectedFeedback(fb);
    setRevTitle(`Client Revision: ${fb.comment.slice(0, 60)}`);
    setRevDesc(fb.comment);
    setRevAssigneeId('');
    setRevPriority('HIGH');
    setRevDueDate('');
    setResolutionNote('Scheduled revision task for delivery team.');
  };

  return (
    <div className="grid gap-6 lg:grid-cols-2">
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-base">
            <CheckCircle2 className="h-4 w-4 text-brand-blue" />
            <span>Client Feedback &amp; Revision Requests</span>
          </CardTitle>
          <CardDescription>
            Review client feedback submissions and convert revision requests into assigned tasks.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-3">
          {feedbackQuery.isLoading ? (
            <Loader2 className="h-4 w-4 animate-spin" />
          ) : (feedbackQuery.data || []).length === 0 ? (
            <p className="text-sm text-ink-muted">No client feedback submitted for this project yet.</p>
          ) : (
            (feedbackQuery.data || []).map((fb) => (
              <div key={fb.id} className="rounded-lg border border-surface-border p-3 text-sm">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <Badge variant={FEEDBACK_BADGE[fb.status] || 'neutral'}>{fb.status}</Badge>
                    <Badge variant="info">{fb.feedbackType}</Badge>
                    {fb.rating ? <span className="text-xs font-medium">{fb.rating}/5</span> : null}
                  </div>
                  <span className="text-xs text-ink-muted">{formatDateTime(fb.createdAt)}</span>
                </div>
                <p className="mt-2 whitespace-pre-wrap text-ink-primary">{fb.comment}</p>
                <p className="mt-1 text-xs text-ink-muted">From: {fb.submittedByName}</p>
                {fb.resolutionNote && (
                  <p className="mt-1.5 rounded bg-surface-subtle p-2 text-xs text-ink-secondary">
                    Resolution: {fb.resolutionNote}
                  </p>
                )}
                {fb.status === 'OPEN' && (
                  <div className="mt-2.5 flex flex-wrap gap-2">
                    <Button size="sm" onClick={() => openRevisionDialog(fb)}>
                      <PlusCircle className="mr-1.5 h-3.5 w-3.5" />
                      Create Revision Task
                    </Button>
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() =>
                        resolveMutation.mutate({
                          feedbackId: fb.id,
                          payload: {
                            status: 'RESOLVED',
                            resolutionNote: 'Reviewed and acknowledged by Project Manager.',
                            createRevisionTask: false,
                          },
                        })
                      }
                    >
                      Mark Resolved
                    </Button>
                  </div>
                )}
              </div>
            ))
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-base">
            <MessageSquare className="h-4 w-4 text-brand-blue" />
            <span>Direct Client &ndash; Project Manager Messages</span>
          </CardTitle>
          <CardDescription>
            Shared communication thread visible to the client and managing delivery team.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="max-h-80 space-y-2.5 overflow-y-auto pr-1">
            {(messagesQuery.data || []).length === 0 ? (
              <p className="text-sm text-ink-muted">No messages yet. Start a conversation below.</p>
            ) : (
              (messagesQuery.data || []).map((m) => (
                <div key={m.id} className="rounded-lg border border-surface-border bg-surface-subtle p-3 text-sm">
                  <div className="flex items-center justify-between text-xs text-ink-muted">
                    <span className="font-semibold text-ink-primary">
                      {m.senderName} ({m.senderRole})
                    </span>
                    <span>{formatDateTime(m.createdAt)}</span>
                  </div>
                  <p className="mt-1 whitespace-pre-wrap text-ink-primary">{m.body}</p>
                </div>
              ))
            )}
          </div>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (!msgBody.trim()) return;
              sendMsgMutation.mutate(msgBody.trim());
            }}
            className="flex gap-2"
          >
            <Input
              value={msgBody}
              onChange={(e) => setMsgBody(e.target.value)}
              placeholder="Write a client-visible update or reply..."
              aria-label="Project message body"
            />
            <Button type="submit" disabled={sendMsgMutation.isPending || !msgBody.trim()}>
              <Send className="mr-1.5 h-4 w-4" />
              Send
            </Button>
          </form>
        </CardContent>
      </Card>

      <Dialog open={Boolean(selectedFeedback)} onOpenChange={(o) => !o && setSelectedFeedback(null)}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle>Create Revision Task from Feedback</DialogTitle>
            <DialogDescription>
              Assign a revision task to an employee and notify the client.
            </DialogDescription>
          </DialogHeader>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (!selectedFeedback) return;
              resolveMutation.mutate({
                feedbackId: selectedFeedback.id,
                payload: {
                  status: 'IN_PROGRESS',
                  resolutionNote: resolutionNote.trim() || null,
                  createRevisionTask: true,
                  revisionTaskTitle: revTitle.trim(),
                  revisionTaskDescription: revDesc.trim(),
                  assigneeId: revAssigneeId ? Number(revAssigneeId) : null,
                  priority: revPriority,
                  dueDate: revDueDate || null,
                },
              });
            }}
            className="space-y-3"
          >
            <div className="space-y-1">
              <Label htmlFor="rev-title">Revision Task Title</Label>
              <Input id="rev-title" value={revTitle} onChange={(e) => setRevTitle(e.target.value)} required />
            </div>
            <div className="space-y-1">
              <Label htmlFor="rev-desc">Task Instructions</Label>
              <Textarea id="rev-desc" rows={3} value={revDesc} onChange={(e) => setRevDesc(e.target.value)} required />
            </div>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
              <div className="space-y-1">
                <Label htmlFor="rev-assignee">Assign Employee</Label>
                <select
                  id="rev-assignee"
                  value={revAssigneeId}
                  onChange={(e) => setRevAssigneeId(e.target.value)}
                  className="flex h-10 w-full rounded-md border border-surface-border bg-surface-white px-2 text-sm"
                  required
                >
                  <option value="">Select Employee...</option>
                  {employeeOptions.map((u) => (
                    <option key={u.id} value={u.id}>{u.name || u.fullName || u.email}</option>
                  ))}
                </select>
              </div>
              <div className="space-y-1">
                <Label htmlFor="rev-priority">Priority</Label>
                <select
                  id="rev-priority"
                  value={revPriority}
                  onChange={(e) => setRevPriority(e.target.value)}
                  className="flex h-10 w-full rounded-md border border-surface-border bg-surface-white px-2 text-sm"
                >
                  <option value="MEDIUM">MEDIUM</option>
                  <option value="HIGH">HIGH</option>
                  <option value="URGENT">URGENT</option>
                </select>
              </div>
              <div className="space-y-1">
                <Label htmlFor="rev-due">Due Date</Label>
                <Input id="rev-due" type="date" value={revDueDate} onChange={(e) => setRevDueDate(e.target.value)} />
              </div>
            </div>
            <div className="space-y-1">
              <Label htmlFor="rev-note">Client Resolution Note</Label>
              <Input id="rev-note" value={resolutionNote} onChange={(e) => setResolutionNote(e.target.value)} />
            </div>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setSelectedFeedback(null)}>
                Cancel
              </Button>
              <Button type="submit" disabled={resolveMutation.isPending}>
                {resolveMutation.isPending && <Loader2 className="mr-1.5 h-4 w-4 animate-spin" />}
                Create Task &amp; Notify
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
