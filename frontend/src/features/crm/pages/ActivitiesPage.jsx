import * as React from 'react';
import { Search } from 'lucide-react';
import { Badge } from '@/components/ui/Badge';
import { Input } from '@/components/ui/Input';
import { Label } from '@/components/ui/Label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/Select';
import { Pagination } from '@/components/tables/Pagination';
import { ActivityTimeline } from '@/features/crm/components/ActivityTimeline';
import { CrmSubNav } from '@/features/crm/components/CrmSubNav';
import { ACTIVITY_TYPE_META, ACTIVITY_TYPES } from '@/features/crm/constants/crmVocabulary';
import { useActivitiesList } from '@/features/crm/hooks/useCrmQueries';
import { DEFAULT_CRM_PAGE_SIZE } from '@/features/crm/services/crmService';
import { useDocumentTitle } from '@/hooks/useDocumentTitle';

export function ActivitiesPage() {
  useDocumentTitle('CRM Activities');
  const [search, setSearch] = React.useState('');
  const [type, setType] = React.useState('ALL');
  const [page, setPage] = React.useState(1);

  const activitiesQuery = useActivitiesList({
    search: search.trim(),
    type,
    page,
    pageSize: DEFAULT_CRM_PAGE_SIZE,
  });

  const data = activitiesQuery.data;
  const items = data?.items || [];
  const pagination = data?.pagination || { page: 1, totalPages: 1, totalItems: 0 };
  const capabilities = data?.capabilities || {};

  return (
    <div className="space-y-6">
      <header className="space-y-1">
        <div className="flex flex-wrap items-center gap-2">
          <Badge variant="internal">CRM Activity Log</Badge>
        </div>
        <h1 className="type-page-title">Activities</h1>
        <p className="text-sm text-ink-muted">
          Track calls, emails, meetings, WhatsApp threads, follow-up tasks, and internal notes.
        </p>
      </header>

      <CrmSubNav />

      <div className="grid gap-3 rounded-none border border-surface-border bg-surface-white p-4 sm:grid-cols-2">
        <div className="space-y-1.5">
          <Label htmlFor="activities-search">Search Activities</Label>
          <div className="relative">
            <Search
              className="pointer-events-none absolute left-3 top-3 h-4 w-4 text-ink-muted"
              aria-hidden="true"
            />
            <Input
              id="activities-search"
              type="search"
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
              placeholder="Search subject, summary, record, owner..."
              className="pl-9"
            />
          </div>
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="activities-type-filter">Activity Type</Label>
          <Select
            value={type}
            onValueChange={(value) => {
              setType(value);
              setPage(1);
            }}
          >
            <SelectTrigger id="activities-type-filter" aria-label="Filter by activity type">
              <SelectValue placeholder="All activity types" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="ALL">All activity types</SelectItem>
              {ACTIVITY_TYPES.map((item) => (
                <SelectItem key={item} value={item}>
                  {ACTIVITY_TYPE_META[item].label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </div>

      <ActivityTimeline
        title="CRM Activities"
        description="Chronological log across enquiries, leads, contacts, and organizations."
        activities={items}
        isLoading={activitiesQuery.isLoading}
        error={activitiesQuery.error}
        onRetry={() => activitiesQuery.refetch()}
        canLogActivity={Boolean(capabilities.canCreate || capabilities.canLogActivity)}
        showEntityLink
        emptyTitle="No matching activities"
        emptyDescription="Log a new call, email, meeting, WhatsApp update, task, or note, or adjust filters."
      />

      {!activitiesQuery.isLoading && !activitiesQuery.isError && pagination.totalItems > 0 ? (
        <Pagination
          page={pagination.page}
          totalPages={pagination.totalPages}
          onPageChange={setPage}
        />
      ) : null}
    </div>
  );
}
