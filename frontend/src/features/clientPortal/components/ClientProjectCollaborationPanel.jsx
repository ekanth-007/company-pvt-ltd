import * as React from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { CheckCircle2, Loader2, MessageSquare, Send } from 'lucide-react';
import { useToast } from '@/components/feedback/ToastProvider';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/Card';
import { Input } from '@/components/ui/Input';
import { Label } from '@/components/ui/Label';
import { Textarea } from '@/components/ui/Textarea';
import { formatDateTime } from '@/lib/utils/formatters';
import { http } from '@/services/api/http';

export function ClientProjectCollaborationPanel({ project }) {
  const projectId = project?.id;
  const { toast } = useToast();
  const qc = useQueryClient();

  const [feedbackType, setFeedbackType] = React.useState('GENERAL');
  const [rating, setRating] = React.useState('5');
  const [comment, setComment] = React.useState('');
  const [msgBody, setMsgBody] = React.useState('');
  const [confirmNote, setConfirmNote] = React.useState('Final deliverables reviewed and accepted.');

  const feedbackQuery = useQuery({
    queryKey: ['client', 'project-feedback', projectId],
    queryFn: async () => {
      const { data } = await http.get(`/client/projects/${projectId}/feedback`);
      return Array.isArray(data) ? data : [];
    },
    enabled: Boolean(projectId),
  });

  const messagesQuery = useQuery({
    queryKey: ['client', 'project-messages', projectId],
    queryFn: async () => {
      const { data } = await http.get(`/client/projects/${projectId}/messages`);
      return Array.isArray(data) ? data : [];
    },
    enabled: Boolean(projectId),
  });

  const submitFeedbackMut = useMutation({
    mutationFn: async () => {
      const { data } = await http.post(`/client/projects/${projectId}/feedback`, {
        feedbackType,
        rating: rating ? Number(rating) : null,
        comment: comment.trim(),
      });
      return data;
    },
    onSuccess: () => {
      setComment('');
      qc.invalidateQueries({ queryKey: ['client', 'project-feedback', projectId] });
      toast({
        title: feedbackType === 'REVISION_REQUEST' ? 'Revision request submitted' : 'Feedback submitted',
        description: 'Your Project Manager has been notified.',
        variant: 'success',
      });
    },
    onError: (err) => {
      toast({ title: 'Unable to submit feedback', description: err?.message, variant: 'error' });
    },
  });

  const sendMessageMut = useMutation({
    mutationFn: async (body) => {
      const { data } = await http.post(`/client/projects/${projectId}/messages`, { body });
      return data;
    },
    onSuccess: () => {
      setMsgBody('');
      qc.invalidateQueries({ queryKey: ['client', 'project-messages', projectId] });
      toast({ title: 'Message sent to Project Manager', variant: 'success' });
    },
    onError: (err) => {
      toast({ title: 'Unable to send message', description: err?.message, variant: 'error' });
    },
  });

  const confirmCompletionMut = useMutation({
    mutationFn: async () => {
      const { data } = await http.post(`/client/projects/${projectId}/confirm-completion`, {
        note: confirmNote.trim() || null,
      });
      return data;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['client-projects'] });
      toast({
        title: 'Project completion confirmed',
        description: 'Thank you for confirming final project delivery.',
        variant: 'success',
      });
    },
    onError: (err) => {
      toast({ title: 'Confirmation failed', description: err?.message, variant: 'error' });
    },
  });

  return (
    <div className="space-y-6">
      {project?.status === 'COMPLETED' && !project?.clientConfirmedAt && (
        <Card className="border-brand-teal/40 bg-brand-teal/5">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base">
              <CheckCircle2 className="h-5 w-5 text-brand-teal" />
              <span>Confirm Final Project Delivery</span>
            </CardTitle>
            <CardDescription>
              Project status is COMPLETED. Sign off below to confirm your acceptance of final delivery.
            </CardDescription>
          </CardHeader>
          <CardContent className="flex flex-col gap-3 sm:flex-row sm:items-center">
            <Input
              value={confirmNote}
              onChange={(e) => setConfirmNote(e.target.value)}
              placeholder="Optional acceptance note..."
              className="flex-1"
            />
            <Button
              type="button"
              disabled={confirmCompletionMut.isPending}
              onClick={() => confirmCompletionMut.mutate()}
            >
              {confirmCompletionMut.isPending && <Loader2 className="mr-1.5 h-4 w-4 animate-spin" />}
              Confirm Project Completion
            </Button>
          </CardContent>
        </Card>
      )}

      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Submit Feedback or Request Revision</CardTitle>
            <CardDescription>
              Share review feedback or open a revision request routed directly to your Project Manager.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <form
              onSubmit={(e) => {
                e.preventDefault();
                submitFeedbackMut.mutate();
              }}
              className="space-y-3"
            >
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1">
                  <Label htmlFor="cf-type">Type</Label>
                  <select
                    id="cf-type"
                    value={feedbackType}
                    onChange={(e) => setFeedbackType(e.target.value)}
                    className="flex h-10 w-full rounded-md border border-surface-border bg-surface-white px-3 text-sm"
                  >
                    <option value="GENERAL">Project Feedback</option>
                    <option value="DELIVERABLE_REVIEW">Deliverable Review</option>
                    <option value="REVISION_REQUEST">Revision Request</option>
                  </select>
                </div>
                <div className="space-y-1">
                  <Label htmlFor="cf-rating">Rating (1–5)</Label>
                  <select
                    id="cf-rating"
                    value={rating}
                    onChange={(e) => setRating(e.target.value)}
                    className="flex h-10 w-full rounded-md border border-surface-border bg-surface-white px-3 text-sm"
                  >
                    <option value="5">5 - Excellent</option>
                    <option value="4">4 - Good</option>
                    <option value="3">3 - Satisfactory</option>
                    <option value="2">2 - Needs Improvement</option>
                    <option value="1">1 - Critical Issue</option>
                  </select>
                </div>
              </div>
              <div className="space-y-1">
                <Label htmlFor="cf-comment">Feedback / Revision Details</Label>
                <Textarea
                  id="cf-comment"
                  rows={3}
                  value={comment}
                  onChange={(e) => setComment(e.target.value)}
                  required
                  minLength={3}
                  placeholder="Describe your feedback or exact requested revisions..."
                />
              </div>
              <Button type="submit" disabled={submitFeedbackMut.isPending}>
                {submitFeedbackMut.isPending && <Loader2 className="mr-1.5 h-4 w-4 animate-spin" />}
                Submit Feedback
              </Button>
            </form>

            <div className="space-y-2 border-t border-surface-border pt-3">
              <h4 className="text-xs font-semibold uppercase text-ink-muted">
                Submitted Feedback ({(feedbackQuery.data || []).length})
              </h4>
              {(feedbackQuery.data || []).map((fb) => (
                <div key={fb.id} className="rounded border border-surface-border p-2.5 text-xs">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex gap-1.5">
                      <Badge variant="info">{fb.feedbackType}</Badge>
                      <Badge variant={fb.status === 'RESOLVED' ? 'success' : 'warning'}>{fb.status}</Badge>
                    </div>
                    <span className="text-ink-muted">{formatDateTime(fb.createdAt)}</span>
                  </div>
                  <p className="mt-1.5 text-ink-primary">{fb.comment}</p>
                  {fb.resolutionNote && (
                    <p className="mt-1 text-ink-secondary">Manager Update: {fb.resolutionNote}</p>
                  )}
                </div>
              ))}
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base">
              <MessageSquare className="h-4 w-4 text-brand-blue" />
              <span>Messages with Project Manager</span>
            </CardTitle>
            <CardDescription>
              Direct communication with your assigned delivery team.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="max-h-72 space-y-2 overflow-y-auto pr-1">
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
                sendMessageMut.mutate(msgBody.trim());
              }}
              className="flex gap-2"
            >
              <Input
                value={msgBody}
                onChange={(e) => setMsgBody(e.target.value)}
                placeholder="Write a message to your Project Manager..."
                aria-label="Message Project Manager"
              />
              <Button type="submit" disabled={sendMessageMut.isPending || !msgBody.trim()}>
                <Send className="mr-1.5 h-4 w-4" />
                Send
              </Button>
            </form>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
