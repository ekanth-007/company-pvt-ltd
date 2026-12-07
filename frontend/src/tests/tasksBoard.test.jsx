import { QueryClientProvider } from '@tanstack/react-query';
import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { ToastProvider } from '@/components/feedback/ToastProvider';
import {
  formatTaskDate,
  isTaskBlocked,
  isTaskOverdue,
  toTaskDateKey,
} from '@/features/tasks/constants/taskVocabulary';
import { taskQueryKeys } from '@/features/tasks/hooks/useTaskQueries';
import { TaskDetailPage } from '@/features/tasks/pages/TaskDetailPage';
import { TasksWorkspacePage } from '@/features/tasks/pages/TasksWorkspacePage';
import { http } from '@/services/api/http';
import { createTestQueryClient } from '@/tests/testUtils';

const TASKS_ENDPOINT = '/api/v1/tasks';

const FULL_CAPABILITIES = {
  canCreate: true,
  canEdit: true,
  canAssign: true,
  canChangeStatus: true,
  canComment: true,
};

function offsetDateKey(daysOffset) {
  const date = new Date();
  date.setDate(date.getDate() + daysOffset);
  return toTaskDateKey(date);
}

function createSampleTasks() {
  return [
    {
      id: 'tsk-101',
      title: 'Implement OAuth2 PKCE callback handler',
      description: 'Wire session exchange callback and CSRF state verification.',
      status: 'IN_PROGRESS',
      priority: 'HIGH',
      assigneeId: 'emp-01',
      assigneeName: 'Ananya Kulkarni',
      projectId: 'prj-401',
      projectName: 'Sahyadri Client Portal Modernization',
      dueDate: toTaskDateKey(new Date()),
      blockedReason: '',
      comments: [],
      activityHistory: [],
      createdAt: '2026-11-28T09:00:00Z',
      updatedAt: '2026-12-03T14:30:00Z',
    },
    {
      id: 'tsk-102',
      title: 'Resolve ERP webhook signature mismatch',
      description: 'Investigate HMAC-SHA256 payload digest mismatch on warehouse dispatch events.',
      status: 'BLOCKED',
      priority: 'URGENT',
      assigneeId: 'emp-02',
      assigneeName: 'Vikram Nair',
      projectId: 'prj-402',
      projectName: 'Deccan ERP & Warehouse Integration',
      dueDate: offsetDateKey(-2),
      blockedReason: 'Waiting for updated sandbox signing secret from vendor infrastructure team.',
      comments: [
        {
          id: 'cmt-102-1',
          authorName: 'Vikram Nair',
          authorRole: 'DEVELOPER',
          body: 'Internal escalation: vendor Ops has not rotated the staging webhook key yet; flagged in daily standup.',
          visibility: 'INTERNAL_ONLY',
          createdAt: '2026-12-02T16:20:00Z',
        },
        {
          id: 'cmt-102-2',
          authorName: 'Vikram Nair',
          authorRole: 'DEVELOPER',
          body: 'Integration testing is paused pending sandbox credential confirmation from your ERP vendor.',
          visibility: 'CLIENT_VISIBLE',
          createdAt: '2026-12-03T11:00:00Z',
        },
      ],
      activityHistory: [
        {
          id: 'act-102-1',
          action: 'BLOCKED',
          summary: 'Marked task as Blocked pending external vendor signing key.',
          actorName: 'Vikram Nair',
          visibility: 'CLIENT_VISIBLE',
          createdAt: '2026-12-02T16:25:00Z',
        },
        {
          id: 'act-102-2',
          action: 'INTERNAL_ESCALATION',
          summary: 'Escalated vendor dependency in internal delivery triage.',
          actorName: 'Meera Joshi',
          visibility: 'INTERNAL_ONLY',
          createdAt: '2026-12-03T09:10:00Z',
        },
      ],
      createdAt: '2026-11-25T11:00:00Z',
      updatedAt: '2026-12-03T11:00:00Z',
    },
    {
      id: 'tsk-103',
      title: 'Audit WCAG 2.2 AA focus states on client portal tables',
      description: 'Verify keyboard tab order and screen-reader captions.',
      status: 'IN_REVIEW',
      priority: 'MEDIUM',
      assigneeId: 'emp-03',
      assigneeName: 'Kabir Sharma',
      projectId: 'prj-401',
      projectName: 'Sahyadri Client Portal Modernization',
      dueDate: offsetDateKey(-1),
      blockedReason: '',
      comments: [],
      activityHistory: [],
      createdAt: '2026-11-26T10:00:00Z',
      updatedAt: '2026-12-03T13:05:00Z',
    },
    {
      id: 'tsk-104',
      title: 'Run regression suite for offline inspection sync',
      description: 'Execute conflict-resolution test matrix for field technician checklists.',
      status: 'TESTING',
      priority: 'HIGH',
      assigneeId: 'emp-04',
      assigneeName: 'Meera Joshi',
      projectId: 'prj-403',
      projectName: 'Kaveri MedTech Field Companion',
      dueDate: offsetDateKey(5),
      blockedReason: '',
      comments: [],
      activityHistory: [],
      createdAt: '2026-11-29T08:30:00Z',
      updatedAt: '2026-12-03T15:00:00Z',
    },
    {
      id: 'tsk-105',
      title: 'Prepare IAM least-privilege policy matrix',
      description: 'Document role boundaries for production cluster deployments.',
      status: 'TODO',
      priority: 'MEDIUM',
      assigneeId: 'emp-01',
      assigneeName: 'Ananya Kulkarni',
      projectId: 'prj-404',
      projectName: 'Narmada Cloud Security Hardening',
      dueDate: offsetDateKey(8),
      blockedReason: '',
      comments: [],
      activityHistory: [],
      createdAt: '2026-12-01T10:00:00Z',
      updatedAt: '2026-12-01T10:00:00Z',
    },
    {
      id: 'tsk-106',
      title: 'Configure nightly database backup verification',
      description: 'Automate restore-drill checks in staging.',
      status: 'DONE',
      priority: 'LOW',
      assigneeId: 'emp-02',
      assigneeName: 'Vikram Nair',
      projectId: 'prj-404',
      projectName: 'Narmada Cloud Security Hardening',
      dueDate: offsetDateKey(-5),
      blockedReason: '',
      comments: [],
      activityHistory: [],
      createdAt: '2026-11-20T09:00:00Z',
      updatedAt: '2026-11-29T18:00:00Z',
    },
    {
      id: 'tsk-107',
      title: 'Draft API contract handover notes for billing webhooks',
      description: 'Compile idempotency key headers and retry backoff expectations.',
      status: 'TODO',
      priority: 'HIGH',
      assigneeId: 'emp-03',
      assigneeName: 'Kabir Sharma',
      projectId: 'prj-402',
      projectName: 'Deccan ERP & Warehouse Integration',
      dueDate: offsetDateKey(11),
      blockedReason: '',
      comments: [],
      activityHistory: [],
      createdAt: '2026-12-01T12:00:00Z',
      updatedAt: '2026-12-01T12:00:00Z',
    },
    {
      id: 'tsk-108',
      title: 'Finalize onboarding guide for client portal reviewers',
      description: 'Prepare concise walkthrough steps covering deliverable approvals.',
      status: 'BLOCKED',
      priority: 'MEDIUM',
      assigneeId: 'emp-04',
      assigneeName: 'Meera Joshi',
      projectId: 'prj-401',
      projectName: 'Sahyadri Client Portal Modernization',
      dueDate: offsetDateKey(2),
      blockedReason: 'Awaiting final approval on client support SLA response tiers.',
      comments: [],
      activityHistory: [],
      createdAt: '2026-11-27T09:00:00Z',
      updatedAt: '2026-12-02T11:35:00Z',
    },
  ];
}

function setupTasksHttpApi({ capabilities = FULL_CAPABILITIES } = {}) {
  vi.stubEnv('VITE_TASKS_ENDPOINT', TASKS_ENDPOINT);

  let tasks = createSampleTasks();
  let nextTaskSeq = 200;
  let nextCommentSeq = 900;

  const getSpy = vi.spyOn(http, 'get').mockImplementation(async (url, config) => {
    if (url === TASKS_ENDPOINT) {
      const params = config?.params || {};
      const searchNeedle = String(params.search || '')
        .trim()
        .toLowerCase();
      const filtered = tasks
        .filter((item) => {
          if (params.status && item.status !== params.status) return false;
          if (params.priority && item.priority !== params.priority) return false;
          if (
            params.assignee &&
            item.assigneeName.toLowerCase() !== String(params.assignee).toLowerCase()
          ) {
            return false;
          }
          if (params.blockedOnly && !isTaskBlocked(item)) return false;
          if (params.overdueOnly && !isTaskOverdue(item)) return false;
          if (!searchNeedle) return true;
          return [item.id, item.title, item.description, item.projectName, item.assigneeName]
            .filter(Boolean)
            .some((field) => String(field).toLowerCase().includes(searchNeedle));
        })
        .sort((a, b) => String(b.updatedAt || '').localeCompare(String(a.updatedAt || '')));

      const pageSize = Math.max(1, Number(params.pageSize) || 5);
      const total = filtered.length;
      const totalPages = Math.max(1, Math.ceil(total / pageSize));
      const page = Math.min(Math.max(1, Number(params.page) || 1), totalPages);
      const start = (page - 1) * pageSize;

      return {
        data: {
          items: filtered.slice(start, start + pageSize),
          total,
          page,
          pageSize,
          totalPages,
          assignees: Array.from(new Set(tasks.map((t) => t.assigneeName).filter(Boolean))).sort(),
          capabilities,
          summary: {
            total,
            blockedCount: filtered.filter((t) => isTaskBlocked(t)).length,
            overdueCount: filtered.filter((t) => isTaskOverdue(t)).length,
          },
        },
      };
    }

    if (url.startsWith(`${TASKS_ENDPOINT}/`)) {
      const id = decodeURIComponent(url.slice(`${TASKS_ENDPOINT}/`.length));
      const match = tasks.find((entry) => entry.id === id);
      return {
        data: {
          item: match || null,
          capabilities,
        },
      };
    }

    throw new Error(`Unexpected GET URL: ${url}`);
  });

  const postSpy = vi.spyOn(http, 'post').mockImplementation(async (url, payload) => {
    if (url === TASKS_ENDPOINT) {
      const now = new Date().toISOString();
      const created = {
        id: `tsk-${nextTaskSeq++}`,
        title: String(payload.title || '').trim(),
        description: String(payload.description || '').trim(),
        status: payload.status || 'TODO',
        priority: payload.priority || 'MEDIUM',
        assigneeId: payload.assigneeId || null,
        assigneeName: String(payload.assigneeName || '').trim(),
        projectId: payload.projectId || null,
        projectName: String(payload.projectName || '').trim(),
        dueDate: payload.dueDate || null,
        blockedReason: payload.status === 'BLOCKED' ? payload.blockedReason || '' : '',
        comments: [],
        activityHistory: [],
        createdAt: now,
        updatedAt: now,
      };
      tasks = [created, ...tasks];
      return { data: { item: created, capabilities } };
    }

    const commentMatch = url.match(new RegExp(`^${TASKS_ENDPOINT}/([^/]+)/comments$`));
    if (commentMatch) {
      const id = decodeURIComponent(commentMatch[1]);
      const now = new Date().toISOString();
      const comment = {
        id: `cmt-${nextCommentSeq++}`,
        authorName: 'Ananya Kulkarni',
        authorRole: 'ADMIN',
        body: payload.body,
        visibility: payload.visibility || 'INTERNAL_ONLY',
        createdAt: now,
      };
      tasks = tasks.map((entry) =>
        entry.id === id
          ? {
              ...entry,
              updatedAt: now,
              comments: [comment, ...(entry.comments || [])],
            }
          : entry
      );
      const updated = tasks.find((entry) => entry.id === id);
      return { data: { item: updated, comment, capabilities } };
    }

    throw new Error(`Unexpected POST URL: ${url}`);
  });

  const patchSpy = vi.spyOn(http, 'patch').mockImplementation(async (url, payload) => {
    const id = decodeURIComponent(url.slice(`${TASKS_ENDPOINT}/`.length));
    const now = new Date().toISOString();
    tasks = tasks.map((entry) =>
      entry.id === id
        ? {
            ...entry,
            ...payload,
            updatedAt: now,
          }
        : entry
    );
    const updated = tasks.find((entry) => entry.id === id);
    return { data: { item: updated, capabilities } };
  });

  return { getSpy, postSpy, patchSpy };
}

function renderTasksApp(initialEntries = ['/admin/tasks'], queryClient = createTestQueryClient()) {
  return {
    queryClient,
    ...render(
      <MemoryRouter initialEntries={initialEntries}>
        <QueryClientProvider client={queryClient}>
          <ToastProvider>
            <Routes>
              <Route path="/admin/tasks" element={<TasksWorkspacePage />} />
              <Route path="/admin/tasks/:id" element={<TaskDetailPage />} />
              <Route path="/admin/projects/:id" element={<div>Project Detail Route</div>} />
            </Routes>
          </ToastProvider>
        </QueryClientProvider>
      </MemoryRouter>
    ),
  };
}

describe('Phase 6 Tasks Workspace', () => {
  beforeEach(() => {
    vi.unstubAllEnvs();
    vi.restoreAllMocks();
  });

  afterEach(() => {
    vi.unstubAllEnvs();
    vi.restoreAllMocks();
  });

  it('computes overdue, blocked, and consistent date formatting helpers accurately', () => {
    const refDate = new Date('2026-12-04T12:00:00');
    expect(isTaskOverdue({ status: 'IN_PROGRESS', dueDate: '2026-12-01' }, refDate)).toBe(true);
    expect(isTaskOverdue({ status: 'IN_PROGRESS', dueDate: '2026-12-04' }, refDate)).toBe(false);
    expect(isTaskOverdue({ status: 'DONE', dueDate: '2026-11-20' }, refDate)).toBe(false);
    expect(isTaskBlocked({ status: 'BLOCKED' })).toBe(true);
    expect(isTaskBlocked({ status: 'TODO' })).toBe(false);
    expect(formatTaskDate('2026-12-04')).not.toBe('—');
    expect(formatTaskDate(null)).toBe('—');
  });

  it('shows API_CONTRACT_PENDING with retry on workspace and detail when unconfigured', async () => {
    vi.stubEnv('VITE_TASKS_ENDPOINT', '');

    const { unmount } = renderTasksApp(['/admin/tasks']);
    expect(await screen.findByText('Tasks API contract pending')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Try again/i })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /New Task/i })).toBeDisabled();
    expect(screen.queryByText('Implement OAuth2 PKCE callback handler')).not.toBeInTheDocument();
    unmount();

    renderTasksApp(['/admin/tasks/tsk-101']);
    expect(await screen.findByText('Task detail API contract pending')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Try again/i })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /Back to Tasks Workspace/i })).toBeInTheDocument();
  });

  it('renders List, Kanban, and Calendar views with pagination and blocked/overdue indicators', async () => {
    const { getSpy } = setupTasksHttpApi();
    const user = userEvent.setup();

    renderTasksApp(['/admin/tasks']);

    expect(await screen.findByRole('table')).toBeInTheDocument();
    expect(screen.getByText(/Page/i).closest('p')).toHaveTextContent('Page 1 of 2');
    expect(getSpy).toHaveBeenCalledWith(
      TASKS_ENDPOINT,
      expect.objectContaining({ params: expect.objectContaining({ page: 1, pageSize: 5 }) })
    );

    // Blocked & Overdue indicators appear in List view
    expect(screen.getAllByText('Blocked').length).toBeGreaterThanOrEqual(1);
    expect(screen.getAllByText('Overdue').length).toBeGreaterThanOrEqual(1);

    // Paginate to page 2
    await user.click(screen.getByRole('button', { name: 'Next page' }));
    await waitFor(() => {
      expect(screen.getByText(/Page/i).closest('p')).toHaveTextContent('Page 2 of 2');
    });

    // Switch to Kanban Board
    await user.click(screen.getByRole('tab', { name: /Kanban Board/i }));
    const board = await screen.findByRole('region', { name: 'Tasks Kanban board' });
    expect(within(board).getByRole('region', { name: 'To Do status column' })).toBeInTheDocument();
    expect(
      within(board).getByRole('region', { name: 'In Progress status column' })
    ).toBeInTheDocument();
    expect(
      within(board).getByRole('region', { name: 'Blocked status column' })
    ).toBeInTheDocument();
    expect(within(board).getByRole('region', { name: 'Done status column' })).toBeInTheDocument();
    expect(within(board).getByText('Resolve ERP webhook signature mismatch')).toBeInTheDocument();

    // Switch to Calendar Schedule
    await user.click(screen.getByRole('tab', { name: /Calendar Schedule/i }));
    const calendar = await screen.findByRole('region', { name: 'Tasks calendar schedule' });
    expect(within(calendar).getByRole('grid')).toBeInTheDocument();
    expect(within(calendar).getByRole('button', { name: 'Previous month' })).toBeInTheDocument();
    expect(within(calendar).getByRole('button', { name: 'Next month' })).toBeInTheDocument();
    expect(
      within(calendar).getByText('Implement OAuth2 PKCE callback handler')
    ).toBeInTheDocument();
  });

  it('filters tasks by search, status, priority, assignee, blocked, and overdue with empty recovery', async () => {
    const { getSpy } = setupTasksHttpApi();
    const user = userEvent.setup();

    renderTasksApp(['/admin/tasks']);

    await screen.findByRole('table');

    // Filter blocked only
    await user.click(screen.getByLabelText('Blocked only'));
    await waitFor(() => {
      expect(screen.getByText('Resolve ERP webhook signature mismatch')).toBeInTheDocument();
      expect(screen.queryByText('Implement OAuth2 PKCE callback handler')).not.toBeInTheDocument();
    });

    // Combine with overdue only
    await user.click(screen.getByLabelText('Overdue only'));
    await waitFor(() => {
      expect(screen.getByText('Resolve ERP webhook signature mismatch')).toBeInTheDocument();
      expect(
        screen.queryByText('Finalize onboarding guide for client portal reviewers')
      ).not.toBeInTheDocument();
    });

    // Filter by priority & assignee
    await user.selectOptions(screen.getByLabelText('Filter by priority'), 'URGENT');
    await user.selectOptions(screen.getByLabelText('Filter by assignee'), 'Vikram Nair');
    expect(await screen.findByText('Resolve ERP webhook signature mismatch')).toBeInTheDocument();
    expect(getSpy).toHaveBeenLastCalledWith(
      TASKS_ENDPOINT,
      expect.objectContaining({
        params: expect.objectContaining({
          priority: 'URGENT',
          assignee: 'Vikram Nair',
          blockedOnly: true,
          overdueOnly: true,
        }),
      })
    );

    // Search unmatched -> empty state -> clear filters
    await user.type(screen.getByLabelText('Search tasks'), 'nonexistent-task-999');
    expect(await screen.findByText('No tasks match your filters')).toBeInTheDocument();

    await user.click(screen.getAllByRole('button', { name: 'Clear filters' })[0]);
    await waitFor(() => {
      expect(screen.getByText('Implement OAuth2 PKCE callback handler')).toBeInTheDocument();
    });
  });

  it('creates, updates, assigns, and changes task status with TanStack Query invalidation', async () => {
    const { postSpy, patchSpy } = setupTasksHttpApi();
    const user = userEvent.setup();
    const queryClient = createTestQueryClient();
    const invalidateSpy = vi.spyOn(queryClient, 'invalidateQueries');

    renderTasksApp(['/admin/tasks'], queryClient);
    await screen.findByRole('table');

    // Create Task dialog validation + creation
    await user.click(screen.getByRole('button', { name: /New Task/i }));
    const dialog = await screen.findByRole('dialog');

    await user.click(within(dialog).getByRole('button', { name: 'Create Task' }));
    expect(
      await within(dialog).findByText(/Task title must be at least 2 characters/i)
    ).toBeInTheDocument();

    await user.type(
      within(dialog).getByLabelText(/Task title/i),
      'Deploy automated smoke test pipeline'
    );
    await user.selectOptions(within(dialog).getByLabelText(/Priority/i), 'HIGH');
    await user.type(within(dialog).getByLabelText(/Assignee/i), 'Ananya Kulkarni');
    await user.type(
      within(dialog).getByLabelText(/Project name/i),
      'Sahyadri Client Portal Modernization'
    );
    await user.click(within(dialog).getByRole('button', { name: 'Create Task' }));

    await waitFor(() => {
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    });
    expect(postSpy).toHaveBeenCalledWith(
      TASKS_ENDPOINT,
      expect.objectContaining({
        title: 'Deploy automated smoke test pipeline',
        priority: 'HIGH',
        assigneeName: 'Ananya Kulkarni',
      })
    );
    expect(await screen.findByText('Deploy automated smoke test pipeline')).toBeInTheDocument();
    expect(invalidateSpy).toHaveBeenCalledWith(
      expect.objectContaining({ queryKey: taskQueryKeys.all })
    );

    // Inline status update in List view
    const statusSelect = screen.getByLabelText(
      'Change status for Deploy automated smoke test pipeline'
    );
    await user.selectOptions(statusSelect, 'IN_REVIEW');
    await waitFor(() => {
      expect(statusSelect).toHaveValue('IN_REVIEW');
    });
    expect(patchSpy).toHaveBeenCalledWith(
      `${TASKS_ENDPOINT}/tsk-200`,
      expect.objectContaining({ status: 'IN_REVIEW' })
    );
    expect(invalidateSpy).toHaveBeenCalledWith(
      expect.objectContaining({ queryKey: taskQueryKeys.lists() })
    );

    // Assign task via dialog
    await user.click(
      screen.getByRole('button', { name: 'Assign Deploy automated smoke test pipeline' })
    );
    const assignDialog = await screen.findByRole('dialog');
    const assigneeInput = within(assignDialog).getByLabelText(/Assignee name/i);
    await user.clear(assigneeInput);
    await user.type(assigneeInput, 'Kabir Sharma');
    await user.click(within(assignDialog).getByRole('button', { name: 'Save Assignment' }));

    await waitFor(() => {
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    });
    expect(patchSpy).toHaveBeenCalledWith(
      `${TASKS_ENDPOINT}/tsk-200`,
      expect.objectContaining({ assigneeName: 'Kabir Sharma' })
    );

    // Edit task via dialog
    await user.click(
      screen.getByRole('button', { name: 'Edit Deploy automated smoke test pipeline' })
    );
    const editDialog = await screen.findByRole('dialog');
    const titleInput = within(editDialog).getByLabelText(/Task title/i);
    await user.clear(titleInput);
    await user.type(titleInput, 'Deploy Playwright & Vitest smoke pipeline');
    await user.click(within(editDialog).getByRole('button', { name: 'Save Changes' }));

    await waitFor(() => {
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    });
    expect(
      await screen.findByText('Deploy Playwright & Vitest smoke pipeline')
    ).toBeInTheDocument();
  });

  it('separates INTERNAL_ONLY notes from CLIENT_VISIBLE updates on TaskDetailPage and supports posting', async () => {
    const { postSpy } = setupTasksHttpApi();
    const user = userEvent.setup();
    const queryClient = createTestQueryClient();
    const invalidateSpy = vi.spyOn(queryClient, 'invalidateQueries');

    renderTasksApp(['/admin/tasks/tsk-102'], queryClient);

    expect(
      await screen.findByRole('heading', { name: 'Resolve ERP webhook signature mismatch' })
    ).toBeInTheDocument();
    expect(screen.getByText('Task is currently blocked')).toBeInTheDocument();
    expect(screen.getByText('Task is overdue')).toBeInTheDocument();
    expect(
      screen.getByRole('link', { name: 'Deccan ERP & Warehouse Integration' })
    ).toHaveAttribute('href', '/admin/projects/prj-402');

    // Structural separation check between Internal Only and Client-Visible sections
    const internalSection = screen.getByLabelText('Internal only notes and activity');
    const clientSection = screen.getByLabelText('Client-visible updates and activity');

    expect(
      within(internalSection).getByText(
        /Internal escalation: vendor Ops has not rotated the staging webhook key/i
      )
    ).toBeInTheDocument();
    expect(
      within(clientSection).queryByText(/Internal escalation: vendor Ops/i)
    ).not.toBeInTheDocument();

    expect(
      within(clientSection).getByText(
        /Integration testing is paused pending sandbox credential confirmation/i
      )
    ).toBeInTheDocument();
    expect(
      within(internalSection).queryByText(
        /Integration testing is paused pending sandbox credential confirmation/i
      )
    ).not.toBeInTheDocument();

    // Post a new CLIENT_VISIBLE update and verify it lands ONLY in client-visible section
    await user.selectOptions(screen.getByLabelText(/Visibility boundary/i), 'CLIENT_VISIBLE');
    await user.type(
      screen.getByLabelText(/^Comment/i),
      'Vendor confirmed sandbox key rotation window for tomorrow morning.'
    );
    await user.click(screen.getByRole('button', { name: 'Post Comment' }));

    await waitFor(() => {
      expect(
        within(clientSection).getByText(
          'Vendor confirmed sandbox key rotation window for tomorrow morning.'
        )
      ).toBeInTheDocument();
    });
    expect(postSpy).toHaveBeenCalledWith(`${TASKS_ENDPOINT}/tsk-102/comments`, {
      body: 'Vendor confirmed sandbox key rotation window for tomorrow morning.',
      visibility: 'CLIENT_VISIBLE',
    });
    expect(
      within(internalSection).queryByText(
        'Vendor confirmed sandbox key rotation window for tomorrow morning.'
      )
    ).not.toBeInTheDocument();

    expect(invalidateSpy).toHaveBeenCalledWith(
      expect.objectContaining({ queryKey: taskQueryKeys.detail('tsk-102') })
    );
  });

  it('enforces capability-gated controls in API mode across workspace and detail views', async () => {
    const restrictedCapabilities = {
      canCreate: false,
      canEdit: false,
      canAssign: false,
      canChangeStatus: false,
      canComment: false,
    };
    setupTasksHttpApi({ capabilities: restrictedCapabilities });

    const { unmount } = renderTasksApp(['/admin/tasks']);
    await screen.findByRole('table');

    expect(screen.getByRole('button', { name: /New Task/i })).toBeDisabled();
    expect(
      screen.getByLabelText('Change status for Implement OAuth2 PKCE callback handler')
    ).toBeDisabled();
    expect(
      screen.getByRole('button', { name: 'Assign Implement OAuth2 PKCE callback handler' })
    ).toBeDisabled();
    expect(
      screen.getByRole('button', { name: 'Edit Implement OAuth2 PKCE callback handler' })
    ).toBeDisabled();
    unmount();

    renderTasksApp(['/admin/tasks/tsk-101']);
    expect(
      await screen.findByRole('heading', { name: 'Implement OAuth2 PKCE callback handler' })
    ).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Assign Task/i })).toBeDisabled();
    expect(screen.getByRole('button', { name: /Edit Task/i })).toBeDisabled();
    expect(screen.getByRole('button', { name: /Update Status/i })).toBeDisabled();
    expect(screen.getByRole('button', { name: /Post Comment/i })).toBeDisabled();
  });
});
