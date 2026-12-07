import * as React from 'react';
import { Link } from 'react-router-dom';
import { Bell, CheckCheck, ExternalLink, RefreshCw } from 'lucide-react';
import { Alert } from '@/components/feedback/Alert';
import { EmptyState } from '@/components/feedback/EmptyState';
import { ErrorState } from '@/components/feedback/ErrorState';
import { useToast } from '@/components/feedback/ToastProvider';
import { Pagination } from '@/components/tables/Pagination';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/Card';
import { Skeleton } from '@/components/ui/Skeleton';
import {
  useAdminNotifications,
  useMarkAdminNotificationReadMutation,
  useMarkAllAdminNotificationsReadMutation,
} from '@/features/notifications/hooks/useNotificationsQueries';
import {
  API_CONTRACT_PENDING_CODE,
  DEFAULT_ADMIN_NOTIFICATIONS_PAGE_SIZE,
} from '@/features/notifications/services/notificationsService';
import { useDocumentTitle } from '@/hooks/useDocumentTitle';

function formatNotificationTime(isoString) {
  if (!isoString) return '—';
  const parsed = new Date(isoString);
  if (Number.isNaN(parsed.getTime())) return isoString;
  return new Intl.DateTimeFormat('en-IN', {
    dateStyle: 'medium',
    timeStyle: 'short',
  }).format(parsed);
}

/**
 * Admin Notifications Center page (`/admin/notifications`).
 * Supports All/Unread filter, category filter, unread indicators, mark-read,
 * mark-all-read, query invalidation, and safe `/admin/*` deep links.
 */
export function NotificationsCenterPage() {
  useDocumentTitle('Notifications Center');
  const { toast } = useToast();

  const [filter, setFilter] = React.useState('ALL');
  const [category, setCategory] = React.useState('ALL');
  const [page, setPage] = React.useState(1);

  const notificationsQuery = useAdminNotifications({
    filter,
    category,
    page,
    pageSize: DEFAULT_ADMIN_NOTIFICATIONS_PAGE_SIZE,
  });

  const markReadMutation = useMarkAdminNotificationReadMutation({
    onSuccess: () => {
      toast({
        title: 'Notification marked as read',
        variant: 'info',
      });
    },
  });

  const markAllMutation = useMarkAllAdminNotificationsReadMutation({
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
  const categories = data?.categories || [];
  const pagination = data?.pagination || {
    page: 1,
    pageSize: DEFAULT_ADMIN_NOTIFICATIONS_PAGE_SIZE,
    totalItems: 0,
    totalPages: 1,
  };
  const isContractPending = notificationsQuery.error?.code === API_CONTRACT_PENDING_CODE;
  const canMarkAllRead = Boolean(data?.capabilities?.canMarkAllRead !== false);

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 rounded-none border border-surface-border border-t-2 border-t-navy-950 bg-surface-white p-5 lg:flex-row lg:items-center lg:justify-between lg:p-6">
        <div className="space-y-1.5">
          <div className="flex flex-wrap items-center gap-2">
            <Badge variant="internal" icon={Bell}>
              Internal Staff
            </Badge>
            <Badge variant="info">Phase 9 Notifications</Badge>
            {data ? (
              <Badge
                variant={unreadCount > 0 ? 'accent' : 'neutral'}
                data-testid="admin-unread-badge"
              >
                Unread: {unreadCount}
              </Badge>
            ) : null}
          </div>
          <h1 className="type-page-title">Notifications Center</h1>
          <p className="max-w-2xl text-sm text-ink-muted">
            Operational alerts across enquiries, sales quotations, projects, support tickets, and
            billing records with deep links to related Admin views.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => notificationsQuery.refetch()}
            disabled={notificationsQuery.isFetching}
          >
            <RefreshCw className="h-4 w-4" aria-hidden="true" />
            <span>Refresh</span>
          </Button>
          <Button
            type="button"
            variant="primary"
            size="sm"
            disabled={!data || !canMarkAllRead || unreadCount === 0 || markAllMutation.isPending}
            onClick={() => markAllMutation.mutate()}
          >
            <CheckCheck className="h-4 w-4" aria-hidden="true" />
            <span>Mark all as read</span>
          </Button>
          <Button variant="outline" size="sm" asChild>
            <Link to="/admin">Dashboard</Link>
          </Button>
        </div>
      </div>

      {markReadMutation.isError || markAllMutation.isError ? (
        <Alert variant="error" title="Unable to update notification status">
          {markReadMutation.error?.message || markAllMutation.error?.message}
        </Alert>
      ) : null}

      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div
          className="flex flex-wrap items-center gap-2"
          role="group"
          aria-label="Notification read status filter"
        >
          <Button
            type="button"
            size="sm"
            variant={filter === 'ALL' ? 'primary' : 'outline'}
            aria-pressed={filter === 'ALL'}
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
            aria-pressed={filter === 'UNREAD'}
            onClick={() => {
              setFilter('UNREAD');
              setPage(1);
            }}
          >
            Unread Only
          </Button>
        </div>

        {categories.length > 0 ? (
          <div
            className="flex flex-wrap items-center gap-1.5"
            role="group"
            aria-label="Notification category filter"
          >
            <Button
              type="button"
              size="sm"
              variant={category === 'ALL' ? 'primary' : 'ghost'}
              aria-pressed={category === 'ALL'}
              onClick={() => {
                setCategory('ALL');
                setPage(1);
              }}
            >
              All Categories
            </Button>
            {categories.map((cat) => (
              <Button
                key={cat}
                type="button"
                size="sm"
                variant={category === cat ? 'primary' : 'ghost'}
                aria-pressed={category === cat}
                onClick={() => {
                  setCategory(cat);
                  setPage(1);
                }}
              >
                {cat}
              </Button>
            ))}
          </div>
        ) : null}
      </div>

      {notificationsQuery.isLoading ? (
        <Card data-testid="notifications-loading">
          <CardContent className="space-y-3 p-6">
            <Skeleton className="h-16 w-full" />
            <Skeleton className="h-16 w-full" />
            <Skeleton className="h-16 w-full" />
          </CardContent>
        </Card>
      ) : isContractPending ? (
        <ErrorState
          title="Admin Notifications API Contract Pending"
          description={notificationsQuery.error.message}
          onRetry={() => notificationsQuery.refetch()}
          retryLabel="Retry"
        />
      ) : notificationsQuery.isError ? (
        <ErrorState
          title="Unable to load notifications"
          description={notificationsQuery.error.message}
          onRetry={() => notificationsQuery.refetch()}
          retryLabel="Retry"
        />
      ) : items.length === 0 ? (
        <EmptyState
          title={filter === 'UNREAD' ? 'No unread notifications' : 'No notifications'}
          description={
            filter === 'UNREAD'
              ? 'All admin operational alerts have been marked as read.'
              : 'No notifications match your selected filters right now.'
          }
        />
      ) : (
        <div className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle className="text-base">Admin Notification Feed</CardTitle>
              <CardDescription>
                Review operational alerts, mark items as read, or jump directly to the linked Admin
                record.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <ul className="space-y-3" aria-label="Admin notifications list">
                {items.map((item) => (
                  <li
                    key={item.id}
                    data-testid={`notification-item-${item.id}`}
                    className={`flex flex-col gap-3 rounded-none border p-4 sm:flex-row sm:items-start sm:justify-between ${
                      item.isRead
                        ? 'border-surface-border bg-surface-white'
                        : 'border-brand-blue/35 bg-brand-blue/5'
                    }`}
                  >
                    <div className="space-y-1.5">
                      <div className="flex flex-wrap items-center gap-2">
                        {!item.isRead ? (
                          <Badge variant="info">
                            <span
                              className="inline-block h-1.5 w-1.5 rounded-full bg-brand-blue"
                              aria-hidden="true"
                            />
                            <span>Unread</span>
                          </Badge>
                        ) : (
                          <Badge variant="neutral">Read</Badge>
                        )}
                        {item.category ? <Badge variant="neutral">{item.category}</Badge> : null}
                        {item.severity === 'warning' || item.severity === 'danger' ? (
                          <Badge variant={item.severity === 'danger' ? 'danger' : 'warning'}>
                            {item.severity === 'danger' ? 'Critical' : 'Attention'}
                          </Badge>
                        ) : null}
                        {item.createdAt ? (
                          <time dateTime={item.createdAt} className="text-xs text-ink-muted">
                            {formatNotificationTime(item.createdAt)}
                          </time>
                        ) : null}
                      </div>
                      <p className="text-sm font-semibold text-navy-950">{item.title}</p>
                      <p className="text-sm text-ink-muted">{item.message}</p>
                    </div>

                    <div className="flex flex-wrap items-center gap-2 sm:shrink-0">
                      {item.capabilities.canNavigate && item.relatedPath ? (
                        <Button variant="outline" size="sm" asChild>
                          <Link to={item.relatedPath}>
                            <span>{item.relatedLabel || 'Open record'}</span>
                            <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                          </Link>
                        </Button>
                      ) : null}
                      {!item.isRead && item.capabilities.canMarkRead ? (
                        <Button
                          type="button"
                          variant="primary"
                          size="sm"
                          aria-label={`Mark as read: ${item.title}`}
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
