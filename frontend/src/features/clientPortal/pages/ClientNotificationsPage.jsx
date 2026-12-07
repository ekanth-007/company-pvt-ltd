import * as React from 'react';
import { Link } from 'react-router-dom';
import { Bell, CheckCheck, ExternalLink } from 'lucide-react';
import { Alert } from '@/components/feedback/Alert';
import { EmptyState } from '@/components/feedback/EmptyState';
import { ErrorState } from '@/components/feedback/ErrorState';
import { useToast } from '@/components/feedback/ToastProvider';
import { Pagination } from '@/components/tables/Pagination';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/Card';
import { Skeleton } from '@/components/ui/Skeleton';
import { ClientBoundaryNotice } from '@/features/clientPortal/components/ClientBoundaryNotice';
import {
  useClientNotifications,
  useMarkAllClientNotificationsReadMutation,
  useMarkClientNotificationReadMutation,
} from '@/features/clientPortal/hooks/useClientPortalQueries';
import { API_CONTRACT_PENDING_CODE } from '@/features/clientPortal/services/clientPortalService';
import { formatTaskDateTime } from '@/features/tasks/constants/taskVocabulary';
import { useDocumentTitle } from '@/hooks/useDocumentTitle';

/**
 * Client Notifications page (`/client/notifications`).
 * Displays unread indicators, mark-read actions, and client-scoped deep links.
 */
export function ClientNotificationsPage() {
  useDocumentTitle('Notifications');
  const { toast } = useToast();

  const [filter, setFilter] = React.useState('ALL');
  const [page, setPage] = React.useState(1);

  const notificationsQuery = useClientNotifications({ filter, page, pageSize: 10 });
  const markReadMutation = useMarkClientNotificationReadMutation({
    onSuccess: () => {
      toast({
        title: 'Notification marked as read',
        variant: 'info',
      });
    },
  });
  const markAllMutation = useMarkAllClientNotificationsReadMutation({
    onSuccess: () => {
      toast({
        title: 'All notifications marked as read',
        variant: 'success',
      });
    },
  });

  const data = notificationsQuery.data;
  const items = data?.items || [];
  const unreadCount = data?.unreadCount ?? 0;
  const pagination = data?.pagination || { page: 1, pageSize: 10, totalItems: 0, totalPages: 1 };
  const isContractPending = notificationsQuery.error?.code === API_CONTRACT_PENDING_CODE;

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 rounded-none border border-surface-border border-t-2 border-t-navy-950 bg-surface-white p-5 sm:flex-row sm:items-center sm:justify-between sm:p-6">
        <div className="space-y-1.5">
          <div className="flex flex-wrap items-center gap-2">
            <Badge variant="success" icon={Bell}>
              Client-Visible Workspace
            </Badge>
            {data ? (
              <Badge variant={unreadCount > 0 ? 'accent' : 'neutral'}>Unread: {unreadCount}</Badge>
            ) : null}
          </div>
          <h1 className="type-page-title">Notifications</h1>
          <p className="max-w-2xl text-sm text-ink-muted">
            Milestone updates, shared deliverables, approval requests, and billing alerts for your
            organization.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Button
            type="button"
            variant="outline"
            size="sm"
            disabled={!data || unreadCount === 0 || markAllMutation.isPending}
            onClick={() => markAllMutation.mutate()}
          >
            <CheckCheck className="h-4 w-4" aria-hidden="true" />
            <span>Mark all as read</span>
          </Button>
          <Button variant="outline" size="sm" asChild>
            <Link to="/client">Back to Dashboard</Link>
          </Button>
        </div>
      </div>

      <ClientBoundaryNotice />

      {markReadMutation.isError || markAllMutation.isError ? (
        <Alert variant="error" title="Unable to update notification status">
          {markReadMutation.error?.message || markAllMutation.error?.message}
        </Alert>
      ) : null}

      <div
        className="flex flex-wrap items-center gap-2"
        role="group"
        aria-label="Notification filter"
      >
        <Button
          type="button"
          size="sm"
          variant={filter === 'ALL' ? 'primary' : 'outline'}
          onClick={() => {
            setFilter('ALL');
            setPage(1);
          }}
        >
          All
        </Button>
        <Button
          type="button"
          size="sm"
          variant={filter === 'UNREAD' ? 'primary' : 'outline'}
          onClick={() => {
            setFilter('UNREAD');
            setPage(1);
          }}
        >
          Unread Only
        </Button>
      </div>

      {notificationsQuery.isLoading ? (
        <Card>
          <CardContent className="space-y-3 p-6">
            <Skeleton className="h-16 w-full" />
            <Skeleton className="h-16 w-full" />
          </CardContent>
        </Card>
      ) : isContractPending ? (
        <ErrorState
          title="Client Notifications API Contract Pending"
          description={notificationsQuery.error.message}
          onRetry={() => notificationsQuery.refetch()}
        />
      ) : notificationsQuery.isError ? (
        <ErrorState
          title="Unable to load notifications"
          description={notificationsQuery.error.message}
          onRetry={() => notificationsQuery.refetch()}
        />
      ) : items.length === 0 ? (
        <EmptyState
          title={filter === 'UNREAD' ? 'No unread notifications' : 'No notifications'}
          description={
            filter === 'UNREAD'
              ? 'You are caught up on all client notifications.'
              : 'No notifications have been delivered to your account yet.'
          }
        />
      ) : (
        <div className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle className="text-base">Notification Feed</CardTitle>
              <CardDescription>
                Mark items as read or open the linked client portal record.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <ul className="space-y-3">
                {items.map((item) => (
                  <li
                    key={item.id}
                    className={`flex flex-col gap-3 rounded-none border p-4 sm:flex-row sm:items-start sm:justify-between ${
                      item.isRead
                        ? 'border-surface-border bg-surface-white'
                        : 'border-brand-teal/40 bg-brand-teal/5'
                    }`}
                  >
                    <div className="space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        {!item.isRead ? <Badge variant="success">Unread</Badge> : null}
                        {item.category ? <Badge variant="neutral">{item.category}</Badge> : null}
                        <span className="text-xs text-ink-muted">
                          {formatTaskDateTime(item.createdAt)}
                        </span>
                      </div>
                      <p className="text-sm font-semibold text-navy-950">{item.title}</p>
                      <p className="text-sm text-ink-muted">{item.message}</p>
                    </div>

                    <div className="flex flex-wrap items-center gap-2 sm:shrink-0">
                      {item.relatedPath ? (
                        <Button variant="outline" size="sm" asChild>
                          <Link to={item.relatedPath}>
                            <span>{item.relatedLabel || 'Open record'}</span>
                            <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                          </Link>
                        </Button>
                      ) : null}
                      {!item.isRead ? (
                        <Button
                          type="button"
                          variant="primary"
                          size="sm"
                          disabled={markReadMutation.isPending}
                          onClick={() => markReadMutation.mutate(item.id)}
                        >
                          Mark as read
                        </Button>
                      ) : null}
                    </div>
                  </li>
                ))}
              </ul>
            </CardContent>
          </Card>

          <Pagination
            page={pagination.page}
            totalPages={pagination.totalPages}
            onPageChange={(nextPage) => setPage(nextPage)}
          />
        </div>
      )}
    </div>
  );
}
