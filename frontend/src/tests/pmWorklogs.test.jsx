import { QueryClientProvider } from '@tanstack/react-query';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { ToastProvider } from '@/components/feedback/ToastProvider';
import { PMWorklogsPage } from '@/features/pm/pages/PMWorklogsPage';
import {
  getWorklogSummary,
  listWorklogs,
  parsePositiveNumericId,
} from '@/features/pm/services/pmWorklogService';
import { http } from '@/services/api/http';
import { createTestQueryClient } from '@/tests/testUtils';

const WORKLOGS_ENDPOINT = '/v1/pm/worklogs';
const PROJECTS_ENDPOINT = '/projects';

const SAMPLE_PROJECTS = [
  { id: 10, name: 'Alpha Portal', status: 'ACTIVE' },
  { id: 20, name: 'Beta API', status: 'ACTIVE' },
];

const SAMPLE_WORKLOGS = [
  {
    id: 101,
    projectId: 10,
    projectName: 'Alpha Portal',
    userId: 7,
    userName: 'Aditi Sharma',
    workDate: '2026-12-18',
    hours: 4.5,
    description: 'API validation fix',
    status: 'LOGGED',
  },
];

function renderWorklogsPage(initialEntries = ['/admin/pm/worklogs']) {
  const queryClient = createTestQueryClient();
  return render(
    <QueryClientProvider client={queryClient}>
      <ToastProvider>
        <MemoryRouter initialEntries={initialEntries}>
          <Routes>
            <Route path="/admin/pm/worklogs" element={<PMWorklogsPage />} />
          </Routes>
        </MemoryRouter>
      </ToastProvider>
    </QueryClientProvider>
  );
}

describe('PM Worklogs validation and Project ID mapping', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
    vi.unstubAllEnvs();
    sessionStorage.clear();
  });

  afterEach(() => {
    vi.restoreAllMocks();
    vi.unstubAllEnvs();
    sessionStorage.clear();
  });

  it('rejects non-numeric and non-positive projectId before calling API', async () => {
    vi.stubEnv('VITE_PM_WORKLOGS_ENDPOINT', WORKLOGS_ENDPOINT);
    const getSpy = vi.spyOn(http, 'get').mockResolvedValue({ data: { items: [] } });

    expect(parsePositiveNumericId('', 'projectId')).toBeUndefined();
    expect(parsePositiveNumericId('42', 'projectId')).toBe(42);

    await expect(listWorklogs({ projectId: 'f' })).rejects.toMatchObject({
      status: 400,
      code: 'INVALID_PARAMETER',
      fieldErrors: { projectId: expect.stringContaining("'f'") },
    });

    await expect(listWorklogs({ projectId: '0' })).rejects.toMatchObject({
      status: 400,
      code: 'INVALID_PARAMETER',
    });

    await expect(listWorklogs({ projectId: '-3' })).rejects.toMatchObject({
      status: 400,
      code: 'INVALID_PARAMETER',
    });

    await expect(getWorklogSummary({ projectId: 'f' })).rejects.toMatchObject({
      status: 400,
      code: 'INVALID_PARAMETER',
    });

    await expect(getWorklogSummary({ projectId: '' })).rejects.toMatchObject({
      status: 400,
      code: 'MISSING_PARAMETER',
    });

    expect(getSpy).not.toHaveBeenCalled();

    await listWorklogs({ projectId: '' });
    expect(getSpy).toHaveBeenLastCalledWith(
      WORKLOGS_ENDPOINT,
      expect.objectContaining({
        params: expect.objectContaining({ projectId: undefined, page: 1 }),
      })
    );

    await listWorklogs({ projectId: '10' });
    expect(getSpy).toHaveBeenLastCalledWith(
      WORKLOGS_ENDPOINT,
      expect.objectContaining({
        params: expect.objectContaining({ projectId: 10, page: 1 }),
      })
    );
  });

  it('maps Project Name dropdown options to numeric projectId and ignores invalid URL params', async () => {
    vi.stubEnv('VITE_PM_WORKLOGS_ENDPOINT', WORKLOGS_ENDPOINT);
    vi.stubEnv('VITE_PROJECTS_ENDPOINT', PROJECTS_ENDPOINT);

    const getSpy = vi.spyOn(http, 'get').mockImplementation(async (url, config) => {
      if (url === PROJECTS_ENDPOINT) {
        return { data: { items: SAMPLE_PROJECTS, pagination: { page: 1, totalPages: 1 } } };
      }
      if (url === WORKLOGS_ENDPOINT) {
        return {
          data: {
            items: SAMPLE_WORKLOGS,
            total: 1,
            page: 1,
            pageSize: 10,
            totalPages: 1,
            capabilities: { canApprove: true, canCreate: true },
          },
        };
      }
      return { data: { items: [], params: config?.params } };
    });

    const user = userEvent.setup();
    renderWorklogsPage(['/admin/pm/worklogs?projectId=f']);

    // Wait for projects and initial worklogs load — ensure "f" was never sent to /v1/pm/worklogs
    await waitFor(() => {
      expect(screen.getByRole('option', { name: 'Alpha Portal' })).toBeInTheDocument();
      expect(screen.getByRole('option', { name: 'Beta API' })).toBeInTheDocument();
    });

    const initialWorklogCalls = getSpy.mock.calls.filter(([url]) => url === WORKLOGS_ENDPOINT);
    expect(initialWorklogCalls.length).toBeGreaterThan(0);
    for (const [, config] of initialWorklogCalls) {
      expect(config?.params?.projectId).toBeUndefined();
    }

    // Selecting by Project Name sends numeric ID 10, never project name text
    const projectSelect = screen.getByLabelText('Filter by project');
    await user.selectOptions(projectSelect, '10');

    await waitFor(() => {
      expect(getSpy).toHaveBeenCalledWith(
        WORKLOGS_ENDPOINT,
        expect.objectContaining({
          params: expect.objectContaining({ projectId: 10 }),
        })
      );
    });

    // Typing non-numeric value "f" in User ID shows inline error and never fires API call with userId=f
    const userInput = screen.getByLabelText('Filter by user');
    await user.type(userInput, 'f');
    expect(await screen.findByText('User ID must be a positive number.')).toBeInTheDocument();
    const invalidUserCalls = getSpy.mock.calls.filter(
      ([url, config]) => url === WORKLOGS_ENDPOINT && config?.params?.userId === 'f'
    );
    expect(invalidUserCalls).toHaveLength(0);

    // Valid numeric User ID clears error and sends integer 7
    await user.clear(userInput);
    await user.type(userInput, '7');
    await waitFor(() => {
      expect(getSpy).toHaveBeenCalledWith(
        WORKLOGS_ENDPOINT,
        expect.objectContaining({
          params: expect.objectContaining({ userId: 7 }),
        })
      );
    });
  });

  it('submits Log Worklog with numeric projectId chosen from Project dropdown', async () => {
    vi.stubEnv('VITE_PM_WORKLOGS_ENDPOINT', WORKLOGS_ENDPOINT);
    vi.stubEnv('VITE_PROJECTS_ENDPOINT', PROJECTS_ENDPOINT);

    vi.spyOn(http, 'get').mockImplementation(async (url) => {
      if (url === PROJECTS_ENDPOINT) {
        return { data: { items: SAMPLE_PROJECTS } };
      }
      return {
        data: {
          items: SAMPLE_WORKLOGS,
          total: 1,
          page: 1,
          pageSize: 10,
          totalPages: 1,
          capabilities: { canApprove: true, canCreate: true },
        },
      };
    });

    const postSpy = vi.spyOn(http, 'post').mockResolvedValue({
      data: {
        id: 202,
        projectId: 20,
        projectName: 'Beta API',
        userId: 7,
        userName: 'Aditi Sharma',
        workDate: '2026-12-20',
        hours: 2.5,
        description: 'End-to-end integration test',
        status: 'LOGGED',
      },
    });

    const user = userEvent.setup();
    renderWorklogsPage(['/admin/pm/worklogs']);

    await user.click(screen.getByRole('button', { name: /Log Worklog/i }));
    const dialogProjectSelect = await screen.findByLabelText(/^Project/i, {
      selector: '#wl-project-id',
    });
    await waitFor(() => {
      expect(dialogProjectSelect.querySelector('option[value="20"]')).not.toBeNull();
    });

    await user.selectOptions(dialogProjectSelect, '20');
    await user.type(screen.getByLabelText(/Work Date/i), '2026-12-20');
    await user.type(screen.getByLabelText(/Hours/i), '2.5');
    await user.type(screen.getByLabelText(/Description/i), 'End-to-end integration test');
    await user.click(screen.getByRole('button', { name: /^Log Worklog$/i }));

    await waitFor(() => {
      expect(postSpy).toHaveBeenCalledWith(
        WORKLOGS_ENDPOINT,
        expect.objectContaining({
          projectId: 20,
          taskId: null,
          workDate: '2026-12-20',
          hours: 2.5,
        })
      );
    });
  });
});
