import { QueryClientProvider } from '@tanstack/react-query';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { ToastProvider } from '@/components/feedback/ToastProvider';
import { CompanyStructurePage } from '@/features/company/pages/CompanyStructurePage';
import { http } from '@/services/api/http';
import { createTestQueryClient } from '@/tests/testUtils';

function renderCompanyPage() {
  const queryClient = createTestQueryClient();
  return render(
    <QueryClientProvider client={queryClient}>
      <ToastProvider>
        <MemoryRouter initialEntries={['/admin/company']}>
          <CompanyStructurePage />
        </MemoryRouter>
      </ToastProvider>
    </QueryClientProvider>
  );
}

describe('CompanyStructurePage (Company & Teams)', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  it('renders empty states across Departments, Designations, and Teams & Workloads', async () => {
    const user = userEvent.setup();
    vi.spyOn(http, 'get').mockImplementation(async () => ({ data: [] }));

    renderCompanyPage();

    expect(await screen.findByText(/No departments created yet/i)).toBeInTheDocument();

    await user.click(screen.getByRole('tab', { name: /Designations/i }));
    expect(await screen.findByText(/No designations created yet/i)).toBeInTheDocument();

    await user.click(screen.getByRole('tab', { name: /Teams & Workloads/i }));
    expect(await screen.findByText(/No delivery teams created yet/i)).toBeInTheDocument();
  });

  it('renders error states when Designations or Teams queries fail', async () => {
    const user = userEvent.setup();
    vi.spyOn(http, 'get').mockImplementation(async (url) => {
      if (url === '/admin/departments') return { data: [] };
      if (url === '/admin/designations') throw new Error('Designations unavailable');
      if (url === '/admin/teams') throw new Error('Teams unavailable');
      return { data: [] };
    });

    renderCompanyPage();
    expect(await screen.findByText(/No departments created yet/i)).toBeInTheDocument();

    await user.click(screen.getByRole('tab', { name: /Designations/i }));
    expect(await screen.findByText(/Unable to load designations/i)).toBeInTheDocument();

    await user.click(screen.getByRole('tab', { name: /Teams & Workloads/i }));
    expect(await screen.findByText(/Unable to load teams/i)).toBeInTheDocument();
  });

  it('supports editing departments, designations, and teams & workloads', async () => {
    const user = userEvent.setup();
    vi.spyOn(http, 'get').mockImplementation(async (url) => {
      if (url === '/admin/departments') {
        return {
          data: [
            {
              id: 1,
              name: 'Engineering',
              code: 'ENG',
              headUserId: 10,
              headUserName: 'Aarav',
              description: 'Core dev',
              active: true,
            },
          ],
        };
      }
      if (url === '/admin/designations') {
        return {
          data: [
            {
              id: 2,
              name: 'Backend Engineer',
              departmentId: 1,
              departmentName: 'Engineering',
              levelLabel: 'L2',
              active: true,
            },
          ],
        };
      }
      if (url === '/admin/teams') {
        return {
          data: [
            {
              id: 3,
              name: 'Core Platform Squad',
              departmentId: 1,
              departmentName: 'Engineering',
              leaderId: 10,
              leaderName: 'Aarav',
              description: 'Platform APIs',
              active: true,
              activeTaskCount: 4,
              members: [{ userId: 10, fullName: 'Aarav', activeTaskCount: 4 }],
            },
          ],
        };
      }
      if (url === '/team/assignees') {
        return {
          data: [{ id: 10, name: 'Aarav', email: 'aarav@friendship.local', role: 'ADMIN' }],
        };
      }
      return { data: [] };
    });

    const putSpy = vi.spyOn(http, 'put').mockResolvedValue({ data: {} });

    renderCompanyPage();

    expect(await screen.findByText('Core dev', { exact: false })).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: /^Edit$/i }));
    const deptNameInput = screen.getByLabelText(/^Name$/i);
    await user.clear(deptNameInput);
    await user.type(deptNameInput, 'Platform Engineering');
    await user.click(screen.getByRole('button', { name: /Save Department/i }));

    await waitFor(() => {
      expect(putSpy).toHaveBeenCalledWith(
        '/admin/departments/1',
        expect.objectContaining({ name: 'Platform Engineering', code: 'ENG', active: true })
      );
    });

    await user.click(screen.getByRole('tab', { name: /Designations/i }));
    expect(await screen.findByText('Backend Engineer')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: /^Edit$/i }));
    const desNameInput = screen.getByLabelText(/Designation Name/i);
    await user.clear(desNameInput);
    await user.type(desNameInput, 'Senior Backend Engineer');
    await user.click(screen.getByRole('button', { name: /Save Designation/i }));

    await waitFor(() => {
      expect(putSpy).toHaveBeenCalledWith(
        '/admin/designations/2',
        expect.objectContaining({ name: 'Senior Backend Engineer', active: true })
      );
    });

    await user.click(screen.getByRole('tab', { name: /Teams & Workloads/i }));
    expect(await screen.findByText('Core Platform Squad')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: /^Edit$/i }));
    const teamNameInput = screen.getByLabelText(/Team Name/i);
    await user.clear(teamNameInput);
    await user.type(teamNameInput, 'Platform Delivery Squad');
    await user.click(screen.getByRole('button', { name: /Save Team/i }));

    await waitFor(() => {
      expect(putSpy).toHaveBeenCalledWith(
        '/admin/teams/3',
        expect.objectContaining({
          name: 'Platform Delivery Squad',
          memberUserIds: [10],
          active: true,
        })
      );
    });
  });
});
