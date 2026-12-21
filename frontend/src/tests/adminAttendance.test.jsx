import { QueryClientProvider } from '@tanstack/react-query';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { AxiosError } from 'axios';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { ToastProvider } from '@/components/feedback/ToastProvider';
import { AdminAttendancePage } from '@/features/attendance/pages/AdminAttendancePage';
import { SignInPage } from '@/features/auth/pages/SignInPage';
import { AuthProvider } from '@/features/auth/providers/AuthProvider';
import { EmployeeAttendancePage } from '@/features/employee/pages/EmployeeAttendancePage';
import { http } from '@/services/api/http';
import { createTestQueryClient } from '@/tests/testUtils';

function renderWithToast(ui, initialEntries = ['/']) {
  const queryClient = createTestQueryClient();
  return render(
    <QueryClientProvider client={queryClient}>
      <ToastProvider>
        <MemoryRouter initialEntries={initialEntries}>{ui}</MemoryRouter>
      </ToastProvider>
    </QueryClientProvider>
  );
}

describe('Employee Strict Login Cutoff & Admin Attendance Monitoring', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
    vi.unstubAllEnvs();
  });

  it('displays late login denial on SignInPage without redirecting to /unauthorized', async () => {
    const user = userEvent.setup();
    vi.stubEnv('VITE_AUTH_SIGNIN_ENDPOINT', '/auth/sign-in');

    vi.spyOn(http, 'post').mockImplementation(async (url) => {
      if (url === '/auth/sign-in') {
        const err = new AxiosError('Forbidden');
        err.response = {
          status: 403,
          data: {
            code: 'LATE_LOGIN',
            message:
              'Your login has been denied because the permitted login time of 10:00 AM has passed. Please contact your Admin for late login approval.',
          },
          headers: {},
        };
        err.config = { url: '/auth/sign-in' };
        throw {
          status: 403,
          code: 'LATE_LOGIN',
          message: err.response.data.message,
          isForbidden: true,
          isUnauthorized: false,
          isSessionExpired: false,
          isNetworkError: false,
        };
      }
      throw new Error(`Unexpected POST ${url}`);
    });

    const queryClient = createTestQueryClient();
    render(
      <QueryClientProvider client={queryClient}>
        <MemoryRouter initialEntries={['/auth/sign-in']}>
          <AuthProvider>
            <Routes>
              <Route path="/auth/sign-in" element={<SignInPage />} />
              <Route path="/unauthorized" element={<div>Unauthorized Page</div>} />
            </Routes>
          </AuthProvider>
        </MemoryRouter>
      </QueryClientProvider>
    );

    await user.type(screen.getByLabelText(/Work Email/i), 'emp@friendship.local');
    await user.type(screen.getByPlaceholderText(/Enter your password/i), 'SecretPass#123');
    await user.click(screen.getByRole('button', { name: /Sign In/i }));

    expect(
      await screen.findByText(/Your login has been denied because the permitted login time of 10:00 AM has passed/i)
    ).toBeInTheDocument();
    expect(screen.queryByText('Unauthorized Page')).not.toBeInTheDocument();
  });

  it('renders AdminAttendancePage overview, denied attempts, and approves pending late request', async () => {
    const user = userEvent.setup();
    vi.spyOn(http, 'get').mockImplementation(async (url) => {
      if (url === '/admin/attendance/summary') {
        return {
          data: {
            attendanceDate: '2026-12-17',
            timezone: 'Asia/Kolkata',
            serverTime: '10:15 (Asia/Kolkata)',
            workingDay: true,
            holiday: false,
            totalEmployees: 10,
            presentToday: 7,
            lateToday: 1,
            absentToday: 2,
            pendingLateRequests: 1,
            deniedLoginAttempts: 1,
          },
        };
      }
      if (url === '/admin/attendance/late-requests') {
        return {
          data: [
            {
              id: 55,
              employeeId: 9,
              employeeCode: 'EMP-009',
              employeeName: 'Neha Verma',
              email: 'neha@friendship.local',
              attendanceDate: '2026-12-17',
              approvalStatus: 'PENDING',
              requestedLoginAt: '2026-12-17T04:45:00Z',
            },
          ],
        };
      }
      if (url === '/admin/attendance/login-attempts') {
        return {
          data: [
            {
              id: 88,
              employeeId: 9,
              employeeCode: 'EMP-009',
              employeeName: 'Neha Verma',
              email: 'neha@friendship.local',
              attemptedAt: '2026-12-17T04:45:00Z',
              attendanceDate: '2026-12-17',
              outcome: 'DENIED_LATE_LOGIN',
              rejectionReason: 'LATE_LOGIN',
              ipAddress: '127.0.0.1',
              deviceInfo: 'Chrome',
            },
          ],
        };
      }
      if (url === '/admin/attendance/policy') {
        return {
          data: {
            timezone: 'Asia/Kolkata',
            workingDays: ['MONDAY', 'TUESDAY', 'WEDNESDAY', 'THURSDAY', 'FRIDAY'],
            holidays: [],
          },
        };
      }
      return { data: [] };
    });

    const approveSpy = vi.spyOn(http, 'post').mockResolvedValue({
      data: { id: 55, employeeId: 9, employeeName: 'Neha Verma', approvalStatus: 'APPROVED' },
    });

    renderWithToast(<AdminAttendancePage />, ['/admin/attendance']);

    expect((await screen.findAllByText('Neha Verma')).length).toBeGreaterThan(0);
    expect(screen.getByText('Pending Late Requests')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /Approve/i }));
    await user.type(screen.getByLabelText(/Approval Reason/i), 'Train delay approved');
    await user.click(screen.getByRole('button', { name: /Confirm/i }));

    await waitFor(() => {
      expect(approveSpy).toHaveBeenCalledWith(
        '/admin/attendance/late-approval/9',
        expect.objectContaining({ reason: 'Train delay approved' })
      );
    });
  });

  it('renders EmployeeAttendancePage monthly summary, late approval, calendar, and denied attempts', async () => {
    vi.stubEnv('VITE_EMPLOYEE_ATTENDANCE_ENDPOINT', '/employee/attendance');
    vi.spyOn(http, 'get').mockImplementation(async (url) => {
      if (url === '/employee/attendance') {
        return {
          data: {
            policyConfirmed: true,
            policyMessage: 'Office hours 10:00 AM - 05:00 PM',
            items: [
              {
                id: 1,
                date: '2026-12-17',
                checkInAt: '2026-12-17T05:30:00Z',
                checkOutAt: null,
                status: 'LATE',
                workingMinutes: null,
                workingDurationLabel: 'In Progress',
              },
            ],
            summary: {
              currentStatus: 'CHECKED_IN',
              workDate: '2026-12-17',
              todayRecord: {
                id: 1,
                date: '2026-12-17',
                checkInAt: '2026-12-17T05:30:00Z',
                checkOutAt: null,
                status: 'LATE',
              },
              lateApproval: {
                id: 55,
                status: 'APPROVED',
                reason: 'Transit delay',
              },
              monthlySummary: {
                month: '2026-12',
                presentDays: 10,
                lateDays: 1,
                totalWorkingLabel: '78h 0m',
                deniedAttemptsCount: 1,
              },
              calendarDays: [
                { date: '2026-12-17', dayOfMonth: 17, dayOfWeek: 'THURSDAY', status: 'LATE' },
              ],
              deniedAttempts: [
                {
                  id: 88,
                  attemptedAt: '2026-12-17T04:45:00Z',
                  attendanceDate: '2026-12-17',
                  rejectionReason: 'LATE_LOGIN',
                  ipAddress: '127.0.0.1',
                  deviceInfo: 'Chrome',
                },
              ],
              policy: { timezone: 'Asia/Kolkata' },
            },
            capabilities: { policyConfirmed: true, canCheckIn: false, canCheckOut: true },
          },
        };
      }
      throw new Error(`Unexpected GET ${url}`);
    });

    renderWithToast(<EmployeeAttendancePage />, ['/employee/attendance']);

    expect(await screen.findByText('Transit delay')).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Attendance' })).toBeInTheDocument();
    expect(screen.getByText('78h 0m')).toBeInTheDocument();
    expect(screen.getByText('Monthly Attendance Calendar')).toBeInTheDocument();
    expect(screen.getByText('Previous Denied Login Attempts')).toBeInTheDocument();
  });
});
