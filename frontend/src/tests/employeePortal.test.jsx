import { QueryClientProvider } from '@tanstack/react-query';
import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { ToastProvider } from '@/components/feedback/ToastProvider';
import { EmployeeDashboardPage } from '@/features/dashboard/pages/EmployeeDashboardPage';
import { EmployeeAttendancePage } from '@/features/employee/pages/EmployeeAttendancePage';
import { EmployeeDocumentsPage } from '@/features/employee/pages/EmployeeDocumentsPage';
import { EmployeeLeavePage } from '@/features/employee/pages/EmployeeLeavePage';
import { EmployeeNotificationsPage } from '@/features/employee/pages/EmployeeNotificationsPage';
import { EmployeeProfilePage } from '@/features/employee/pages/EmployeeProfilePage';
import { EmployeeProjectDetailPage } from '@/features/employee/pages/EmployeeProjectDetailPage';
import { EmployeeProjectsPage } from '@/features/employee/pages/EmployeeProjectsPage';
import { EmployeeTaskDetailPage } from '@/features/employee/pages/EmployeeTaskDetailPage';
import { EmployeeTasksPage } from '@/features/employee/pages/EmployeeTasksPage';
import { TeamDirectoryPage } from '@/features/team/pages/TeamDirectoryPage';
import { ROLES } from '@/lib/constants/roles';
import { http } from '@/services/api/http';
import { createTestQueryClient } from '@/tests/testUtils';

if (typeof Element !== 'undefined') {
  if (!Element.prototype.hasPointerCapture) {
    Element.prototype.hasPointerCapture = () => false;
  }
  if (!Element.prototype.releasePointerCapture) {
    Element.prototype.releasePointerCapture = () => {};
  }
  if (!Element.prototype.scrollIntoView) {
    Element.prototype.scrollIntoView = () => {};
  }
}

function renderEmployeeRoutes(initialEntries = ['/employee']) {
  const queryClient = createTestQueryClient();

  const utils = render(
    <QueryClientProvider client={queryClient}>
      <ToastProvider>
        <MemoryRouter initialEntries={initialEntries}>
          <Routes>
            <Route
              path="/employee"
              element={
                <EmployeeDashboardPage user={{ name: 'Ananya Kulkarni', role: ROLES.EMPLOYEE }} />
              }
            />
            <Route path="/employee/projects" element={<EmployeeProjectsPage />} />
            <Route path="/employee/projects/:id" element={<EmployeeProjectDetailPage />} />
            <Route path="/employee/tasks" element={<EmployeeTasksPage />} />
            <Route path="/employee/tasks/:id" element={<EmployeeTaskDetailPage />} />
            <Route path="/employee/team" element={<TeamDirectoryPage portal="employee" />} />
            <Route path="/admin/team" element={<TeamDirectoryPage portal="admin" />} />
            <Route path="/employee/documents" element={<EmployeeDocumentsPage />} />
            <Route path="/employee/attendance" element={<EmployeeAttendancePage />} />
            <Route path="/employee/leave-requests" element={<EmployeeLeavePage />} />
            <Route path="/employee/notifications" element={<EmployeeNotificationsPage />} />
            <Route path="/employee/profile" element={<EmployeeProfilePage />} />
          </Routes>
        </MemoryRouter>
      </ToastProvider>
    </QueryClientProvider>
  );

  return { ...utils, queryClient };
}

function clearAllEmployeeEnvs() {
  vi.stubEnv('VITE_EMPLOYEE_DASHBOARD_ENDPOINT', '');
  vi.stubEnv('VITE_EMPLOYEE_PROJECTS_ENDPOINT', '');
  vi.stubEnv('VITE_EMPLOYEE_TASKS_ENDPOINT', '');
  vi.stubEnv('VITE_TEAM_ENDPOINT', '');
  vi.stubEnv('VITE_EMPLOYEE_DOCUMENTS_ENDPOINT', '');
  vi.stubEnv('VITE_EMPLOYEE_ATTENDANCE_ENDPOINT', '');
  vi.stubEnv('VITE_EMPLOYEE_LEAVE_ENDPOINT', '');
  vi.stubEnv('VITE_EMPLOYEE_PROFILE_ENDPOINT', '');
  vi.stubEnv('VITE_EMPLOYEE_NOTIFICATIONS_ENDPOINT', '');
  vi.stubEnv('VITE_NOTIFICATIONS_ENDPOINT', '');
}

describe('Phase 7 Employee Portal & Team Directory', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
    vi.unstubAllEnvs();
  });

  afterEach(() => {
    vi.restoreAllMocks();
    vi.unstubAllEnvs();
  });

  describe('API_CONTRACT_PENDING and retry states', () => {
    beforeEach(() => {
      clearAllEmployeeEnvs();
    });

    it('renders API_CONTRACT_PENDING with retry across Employee Dashboard, Projects, Tasks, Team, Documents, Notifications, and Profile', async () => {
      const routesAndHeadings = [
        ['/employee', /Employee Dashboard API Contract Pending/i],
        ['/employee/projects', /Employee Projects API Contract Pending/i],
        ['/employee/tasks', /Employee Tasks API Contract Pending/i],
        ['/employee/team', /Team Directory API Contract Pending/i],
        ['/employee/documents', /Employee Documents API Contract Pending/i],
        ['/employee/notifications', /Employee Notifications API Contract Pending/i],
        ['/employee/profile', /Employee Profile API Contract Pending/i],
      ];

      for (const [route, expectedHeading] of routesAndHeadings) {
        const { unmount } = renderEmployeeRoutes([route]);
        expect(await screen.findByText(expectedHeading)).toBeInTheDocument();
        expect(screen.getByRole('button', { name: /Try again/i })).toBeInTheDocument();
        unmount();
      }
    });
  });

  describe('Attendance & Leave non-operational policy gating', () => {
    it('renders Backend Policy & API Pending with disabled controls when endpoints are unconfigured', async () => {
      clearAllEmployeeEnvs();

      const att = renderEmployeeRoutes(['/employee/attendance']);
      expect(await screen.findByText(/Attendance API Contract Pending/i)).toBeInTheDocument();
      expect(screen.getAllByText(/Backend Policy & API Pending/i).length).toBeGreaterThan(0);
      expect(screen.getByRole('button', { name: /Check In/i })).toBeDisabled();
      expect(screen.getByRole('button', { name: /Check Out/i })).toBeDisabled();
      expect(screen.getByRole('button', { name: /Try again/i })).toBeInTheDocument();
      att.unmount();

      const leave = renderEmployeeRoutes(['/employee/leave-requests']);
      expect(await screen.findByText(/Leave Requests API Contract Pending/i)).toBeInTheDocument();
      expect(screen.getAllByText(/Backend Policy & API Pending/i).length).toBeGreaterThan(0);
      expect(screen.getByRole('button', { name: /Submit Leave Request/i })).toBeDisabled();
      expect(screen.getByLabelText(/Leave Type/i)).toBeDisabled();
      expect(screen.getByRole('button', { name: /Try again/i })).toBeInTheDocument();
      leave.unmount();
    });

    it('keeps Attendance and Leave controls non-operational when API returns policyConfirmed=false', async () => {
      clearAllEmployeeEnvs();
      vi.stubEnv('VITE_EMPLOYEE_ATTENDANCE_ENDPOINT', '/api/v1/employee/attendance');
      vi.stubEnv('VITE_EMPLOYEE_LEAVE_ENDPOINT', '/api/v1/employee/leave');

      vi.spyOn(http, 'get').mockImplementation(async (url) => {
        if (url === '/api/v1/employee/attendance') {
          return {
            data: {
              policyConfirmed: false,
              items: [],
              capabilities: { policyConfirmed: false, canCheckIn: false, canCheckOut: false },
            },
          };
        }
        if (url === '/api/v1/employee/leave') {
          return {
            data: {
              policyConfirmed: false,
              leaveTypes: [],
              balances: [],
              items: [],
              capabilities: { policyConfirmed: false, canSubmitLeave: false },
            },
          };
        }
        return { data: {} };
      });

      const att = renderEmployeeRoutes(['/employee/attendance']);
      expect(await screen.findByText(/Gated — Non-Operational/i)).toBeInTheDocument();
      expect(screen.getByRole('button', { name: /Check In/i })).toBeDisabled();
      expect(screen.getByRole('button', { name: /Check Out/i })).toBeDisabled();
      att.unmount();

      const leave = renderEmployeeRoutes(['/employee/leave-requests']);
      expect(await screen.findByText(/Gated — Non-Operational/i)).toBeInTheDocument();
      expect(screen.getByRole('button', { name: /Submit Leave Request/i })).toBeDisabled();
      expect(screen.getByLabelText(/Reason/i)).toBeDisabled();
      leave.unmount();
    });

    it('enables Leave Request form and maps server fieldErrors when backend policy endpoint is confirmed', async () => {
      clearAllEmployeeEnvs();
      vi.stubEnv('VITE_EMPLOYEE_LEAVE_ENDPOINT', '/api/v1/employee/leave');

      const user = userEvent.setup();

      vi.spyOn(http, 'get').mockResolvedValueOnce({
        data: {
          policyConfirmed: true,
          leaveTypes: [{ value: 'CASUAL', label: 'Casual Leave' }],
          items: [],
          capabilities: { policyConfirmed: true, canSubmitLeave: true },
        },
      });

      vi.spyOn(http, 'post').mockRejectedValueOnce({
        status: 422,
        code: 'VALIDATION_ERROR',
        message: 'Leave dates conflict with blackout policy.',
        fieldErrors: {
          startDate: 'Selected date falls within release freeze.',
        },
      });

      renderEmployeeRoutes(['/employee/leave-requests']);

      await waitFor(() => {
        expect(screen.getByRole('button', { name: /Submit Leave Request/i })).toBeEnabled();
      });

      await user.selectOptions(screen.getByLabelText(/Leave Type/i), 'CASUAL');
      await user.type(screen.getByLabelText(/Start Date/i), '2026-12-20');
      await user.type(screen.getByLabelText(/End Date/i), '2026-12-21');
      await user.type(screen.getByLabelText(/Reason/i), 'Family travel outside Pune.');

      await user.click(screen.getByRole('button', { name: /Submit Leave Request/i }));

      expect(
        await screen.findByText(/Leave dates conflict with blackout policy/i)
      ).toBeInTheDocument();
      expect(screen.getByText(/Selected date falls within release freeze/i)).toBeInTheDocument();
    });
  });

  describe('HTTP API Employee Portal workflows', () => {
    let state;

    beforeEach(() => {
      clearAllEmployeeEnvs();
      vi.stubEnv('VITE_EMPLOYEE_DASHBOARD_ENDPOINT', '/api/v1/employee/dashboard');
      vi.stubEnv('VITE_EMPLOYEE_PROJECTS_ENDPOINT', '/api/v1/employee/projects');
      vi.stubEnv('VITE_EMPLOYEE_TASKS_ENDPOINT', '/api/v1/employee/tasks');
      vi.stubEnv('VITE_TEAM_ENDPOINT', '/api/v1/team');
      vi.stubEnv('VITE_EMPLOYEE_DOCUMENTS_ENDPOINT', '/api/v1/employee/documents');
      vi.stubEnv('VITE_EMPLOYEE_NOTIFICATIONS_ENDPOINT', '/api/v1/employee/notifications');
      vi.stubEnv('VITE_EMPLOYEE_PROFILE_ENDPOINT', '/api/v1/employee/profile');

      state = {
        projects: [
          {
            id: 'prj-201',
            code: 'PRJ-SF-01',
            name: 'Payments Gateway Modernization',
            clientName: 'Sahyadri FinTech Solutions Pvt. Ltd.',
            status: 'ACTIVE',
            roleOnProject: 'Senior Full Stack Engineer',
            ownerName: 'Vikram Kulkarni',
            startDate: '2026-07-01T00:00:00Z',
            targetEndDate: '2027-03-31T00:00:00Z',
            progressPercent: 64,
            milestones: [
              {
                id: 'ms-101',
                title: 'M1: Domain Architecture & API Contract Sign-off',
                status: 'COMPLETED',
                dueDate: '2026-08-15T00:00:00Z',
                progressPercent: 100,
              },
            ],
          },
          {
            id: 'prj-202',
            code: 'PRJ-KH-02',
            name: 'Patient Diagnostic Portal',
            clientName: 'Kaveri Health Diagnostics',
            status: 'ACTIVE',
            roleOnProject: 'Frontend Integration Lead',
            ownerName: 'Ananya Joshi',
            startDate: '2026-07-15T00:00:00Z',
            targetEndDate: '2027-02-28T00:00:00Z',
            progressPercent: 78,
            milestones: [
              {
                id: 'ms-201',
                title: 'M1: Patient Booking & Consent UX',
                status: 'COMPLETED',
                dueDate: '2026-10-10T00:00:00Z',
                progressPercent: 100,
              },
            ],
          },
        ],
        tasks: [
          {
            id: 'tsk-101',
            title: 'Implement OAuth2 PKCE callback handler',
            description: 'Wire session exchange callback and CSRF verification.',
            status: 'IN_PROGRESS',
            priority: 'HIGH',
            projectId: 'prj-201',
            projectName: 'Payments Gateway Modernization',
            dueDate: '2027-01-10',
            isOverdue: false,
            blockedReason: '',
            comments: [],
            activityHistory: [],
            capabilities: { canChangeStatus: true, canComment: true },
          },
          {
            id: 'tsk-102',
            title: 'Resolve settlement webhook signature verification',
            description: 'Verify HMAC-SHA256 digest header formatting.',
            status: 'BLOCKED',
            priority: 'URGENT',
            projectId: 'prj-201',
            projectName: 'Payments Gateway Modernization',
            dueDate: '2026-01-01',
            isOverdue: true,
            blockedReason: 'Waiting on sandbox secret.',
            comments: [],
            activityHistory: [],
            capabilities: { canChangeStatus: true, canComment: true },
          },
          {
            id: 'tsk-103',
            title: 'Audit WCAG 2.2 AA keyboard focus on diagnostic table',
            description: 'Accessibility verification.',
            status: 'IN_REVIEW',
            priority: 'MEDIUM',
            projectId: 'prj-202',
            projectName: 'Patient Diagnostic Portal',
            dueDate: '2027-01-20',
            isOverdue: false,
            blockedReason: '',
            comments: [],
            activityHistory: [],
            capabilities: { canChangeStatus: true, canComment: true },
          },
        ],
        team: [
          {
            id: 'emp-101',
            employeeCode: 'FS-101',
            name: 'Ananya Kulkarni',
            roleTitle: 'Senior Full Stack Engineer',
            department: 'Engineering',
            email: 'ananya.kulkarni@friendship.example.com',
            availabilityStatus: 'AVAILABLE',
          },
          {
            id: 'emp-103',
            employeeCode: 'FS-103',
            name: 'Aditi Sharma',
            roleTitle: 'Lead Backend Architect',
            department: 'Engineering',
            email: 'aditi.sharma@friendship.example.com',
            availabilityStatus: 'AVAILABLE',
          },
          {
            id: 'emp-104',
            employeeCode: 'FS-104',
            name: 'Neha Patwardhan',
            roleTitle: 'QA Automation Lead',
            department: 'Quality Engineering',
            email: 'neha.patwardhan@friendship.example.com',
            availabilityStatus: 'AVAILABLE',
          },
        ],
        documents: [
          {
            id: 'edoc-1',
            projectId: 'prj-201',
            projectName: 'Payments Gateway Modernization',
            title: 'Payments Gateway Architecture Blueprint',
            fileName: 'Sahyadri_Payments_Architecture_v2.1.pdf',
            category: 'ARCHITECTURE',
            version: 'v2.1',
            uploadedAt: '2026-11-28T09:45:00Z',
            accessScope: 'PROJECT_TEAM_AUTHORIZED',
            capabilities: { canPreview: true, canDownload: true },
          },
          {
            id: 'edoc-3',
            projectId: 'prj-202',
            projectName: 'Patient Diagnostic Portal',
            title: 'Diagnostic Portal Accessibility Checklist',
            fileName: 'Kaveri_WCAG_Audit_Matrix.pdf',
            category: 'GUIDELINE',
            version: 'v1.0',
            uploadedAt: '2026-11-25T15:10:00Z',
            accessScope: 'PROJECT_TEAM_AUTHORIZED',
            capabilities: { canPreview: true, canDownload: false },
          },
        ],
        notifications: [
          {
            id: 'notif-1',
            title: 'Task assigned: Prepare lab report download permission check',
            message: 'Assigned to you.',
            category: 'TASK_ASSIGNMENT',
            isRead: false,
            createdAt: '2026-12-04T08:30:00Z',
            relatedPath: '/employee/tasks/tsk-101',
          },
          {
            id: 'notif-2',
            title: 'Overdue task alert: Resolve settlement webhook signature verification',
            message: 'Task tsk-102 is blocked.',
            category: 'DUE_DATE',
            isRead: false,
            createdAt: '2026-12-04T07:15:00Z',
            relatedPath: '/employee/tasks/tsk-102',
          },
          {
            id: 'notif-3',
            title: 'Architecture Blueprint v2.1 shared with project team',
            message: 'Uploaded updated architecture docs.',
            category: 'PROJECT_UPDATE',
            isRead: true,
            createdAt: '2026-12-02T11:40:00Z',
            relatedPath: '/employee/projects/prj-201',
          },
        ],
        profile: {
          id: 'emp-101',
          employeeCode: 'FS-101',
          name: 'Ananya Kulkarni',
          email: 'ananya.kulkarni@friendship.example.com',
          role: 'EMPLOYEE',
          roleTitle: 'Senior Full Stack Engineer',
          department: 'Engineering',
          reportingTo: 'Vikram Kulkarni',
          phone: '+91 20 5550 1101',
          location: 'Pune, India (Hybrid)',
          bio: 'Full stack engineer.',
          preferences: {
            notifyTaskAssignments: true,
            notifyDueDateReminders: true,
            notifyProjectUpdates: true,
            notifyDailyDigest: false,
          },
        },
      };

      vi.spyOn(http, 'get').mockImplementation(async (url, config = {}) => {
        const params = config.params || {};
        if (url === '/api/v1/employee/dashboard') {
          return {
            data: {
              summary: {
                activeProjectsCount: state.projects.length,
                openTasksCount: state.tasks.length,
                overdueTasksCount: 1,
                dueSoonCount: 2,
                unreadNotificationsCount: state.notifications.filter((n) => !n.isRead).length,
              },
              upcomingDueTasks: state.tasks.slice(0, 2),
              activeTasks: state.tasks,
              assignedProjects: state.projects,
            },
          };
        }
        if (url === '/api/v1/employee/projects') {
          const search = String(params.search || '').toLowerCase();
          const items = state.projects.filter(
            (p) => !search || p.name.toLowerCase().includes(search)
          );
          return { data: { items, total: items.length } };
        }
        if (url.startsWith('/api/v1/employee/projects/')) {
          const projectId = url.split('/').pop();
          const project = state.projects.find((p) => p.id === projectId);
          return {
            data: {
              item: project,
              milestones: project?.milestones || [],
              tasks: state.tasks.filter((t) => t.projectId === projectId),
              documents: state.documents.filter((d) => d.projectId === projectId),
            },
          };
        }
        if (url === '/api/v1/employee/tasks') {
          const items = state.tasks.filter((t) => !params.overdueOnly || t.isOverdue);
          return {
            data: {
              items,
              total: items.length,
              summary: {
                total: items.length,
                overdueCount: items.filter((t) => t.isOverdue).length,
                blockedCount: items.filter((t) => t.status === 'BLOCKED').length,
              },
            },
          };
        }
        if (url.startsWith('/api/v1/employee/tasks/')) {
          const taskId = url.split('/').pop();
          const task = state.tasks.find((t) => t.id === taskId);
          return { data: { item: task, capabilities: task?.capabilities } };
        }
        if (url === '/api/v1/team') {
          const dept = params.department;
          const items = state.team.filter((m) => !dept || m.department === dept);
          return {
            data: {
              items,
              total: items.length,
              filters: { departments: ['Engineering', 'Quality Engineering'] },
            },
          };
        }
        if (url.startsWith('/api/v1/team/')) {
          const memberId = url.split('/').pop();
          const member = state.team.find((m) => m.id === memberId);
          return { data: { item: member } };
        }
        if (url === '/api/v1/employee/documents') {
          return {
            data: {
              items: state.documents,
              total: state.documents.length,
              filters: { projects: state.projects },
            },
          };
        }
        if (url === '/api/v1/employee/notifications') {
          const unreadCount = state.notifications.filter((n) => !n.isRead).length;
          const items = params.unreadOnly
            ? state.notifications.filter((n) => !n.isRead)
            : state.notifications;
          return { data: { items, unreadCount, total: items.length } };
        }
        if (url === '/api/v1/employee/profile') {
          return { data: { item: state.profile, capabilities: { canEditPreferences: true } } };
        }
        return { data: {} };
      });

      vi.spyOn(http, 'patch').mockImplementation(async (url, body) => {
        if (url.startsWith('/api/v1/employee/tasks/') && url.endsWith('/status')) {
          const taskId = url.split('/')[5];
          const task = state.tasks.find((t) => t.id === taskId);
          if (task) {
            task.status = body.status;
            task.blockedReason = body.blockedReason || '';
          }
          return { data: { item: task } };
        }
        if (url.startsWith('/api/v1/employee/notifications/') && url.endsWith('/read')) {
          const notifId = url.split('/')[5];
          const notif = state.notifications.find((n) => n.id === notifId);
          if (notif) notif.isRead = true;
          return { data: { item: notif } };
        }
        if (url === '/api/v1/employee/profile') {
          state.profile = {
            ...state.profile,
            phone: body.phone ?? state.profile.phone,
            location: body.location ?? state.profile.location,
            bio: body.bio ?? state.profile.bio,
            preferences: {
              notifyTaskAssignments: Boolean(body.notifyTaskAssignments),
              notifyDueDateReminders: Boolean(body.notifyDueDateReminders),
              notifyProjectUpdates: Boolean(body.notifyProjectUpdates),
              notifyDailyDigest: Boolean(body.notifyDailyDigest),
            },
          };
          return { data: { item: state.profile } };
        }
        return { data: {} };
      });

      vi.spyOn(http, 'post').mockImplementation(async (url, body) => {
        if (url.startsWith('/api/v1/employee/tasks/') && url.endsWith('/comments')) {
          const taskId = url.split('/')[5];
          const task = state.tasks.find((t) => t.id === taskId);
          if (task) {
            task.comments = [
              ...(task.comments || []),
              {
                id: 'ecmt-new',
                authorName: 'Ananya Kulkarni',
                authorRole: 'Senior Full Stack Engineer',
                body: body.body,
                createdAt: '2026-12-05T10:00:00Z',
              },
            ];
          }
          return { data: { item: task } };
        }
        if (url === '/api/v1/employee/notifications/mark-all-read') {
          state.notifications = state.notifications.map((n) => ({ ...n, isRead: true }));
          return { data: { updated: state.notifications.length } };
        }
        return { data: {} };
      });
    });

    it('renders Employee Dashboard KPIs, upcoming due dates, and active tasks', async () => {
      renderEmployeeRoutes(['/employee']);

      expect(await screen.findByText('Upcoming Due Dates', { selector: 'h3' })).toBeInTheDocument();
      expect(screen.getByText('Active Assigned Tasks')).toBeInTheDocument();
      expect(screen.getAllByText('Implement OAuth2 PKCE callback handler').length).toBeGreaterThan(
        0
      );
      expect(screen.getByRole('link', { name: /2 unread notifications/i })).toHaveAttribute(
        'href',
        '/employee/notifications'
      );
    });

    it('filters My Projects and opens Project Detail with milestones, tasks, and documents', async () => {
      const user = userEvent.setup();
      renderEmployeeRoutes(['/employee/projects']);

      expect(await screen.findByText('Payments Gateway Modernization')).toBeInTheDocument();

      await user.type(screen.getByLabelText(/Search My Projects/i), 'Diagnostic');
      await waitFor(() => {
        expect(screen.getByText('Patient Diagnostic Portal')).toBeInTheDocument();
        expect(screen.queryByText('Payments Gateway Modernization')).not.toBeInTheDocument();
      });

      await user.click(screen.getByRole('link', { name: 'Patient Diagnostic Portal' }));

      expect(
        await screen.findByRole('heading', { name: 'Patient Diagnostic Portal' })
      ).toBeInTheDocument();
      expect(screen.getByText(/M1: Patient Booking & Consent UX/i)).toBeInTheDocument();

      await user.click(screen.getByRole('tab', { name: /Assigned Tasks/i }));
      expect(
        await screen.findByRole('link', { name: /Audit WCAG 2.2 AA keyboard focus/i })
      ).toBeInTheDocument();

      await user.click(screen.getByRole('tab', { name: /Documents/i }));
      expect(
        await screen.findByText('Diagnostic Portal Accessibility Checklist')
      ).toBeInTheDocument();
    });

    it('filters My Tasks and updates task status and comments in Task Detail', async () => {
      const user = userEvent.setup();
      renderEmployeeRoutes(['/employee/tasks']);

      expect(await screen.findByText('Implement OAuth2 PKCE callback handler')).toBeInTheDocument();

      await user.click(screen.getByLabelText(/Overdue only/i));
      await waitFor(() => {
        expect(
          screen.getByText('Resolve settlement webhook signature verification')
        ).toBeInTheDocument();
        expect(
          screen.queryByText('Implement OAuth2 PKCE callback handler')
        ).not.toBeInTheDocument();
      });

      await user.click(screen.getByLabelText(/Overdue only/i));
      await user.click(
        await screen.findByRole('link', { name: 'Implement OAuth2 PKCE callback handler' })
      );

      expect(
        await screen.findByRole('heading', { name: 'Implement OAuth2 PKCE callback handler' })
      ).toBeInTheDocument();

      await user.selectOptions(screen.getByLabelText(/Task Status/i), 'BLOCKED');
      await user.type(
        screen.getByLabelText(/Blocked Reason/i),
        'Awaiting staging callback URL allowlist'
      );
      await user.click(screen.getByRole('button', { name: /Update Status/i }));

      expect(
        await screen.findByText(/Awaiting staging callback URL allowlist/i)
      ).toBeInTheDocument();

      await user.type(screen.getByLabelText(/Add Comment/i), 'Verified CSRF state token logic.');
      await user.click(screen.getByRole('button', { name: /Post Comment/i }));

      expect(await screen.findByText('Verified CSRF state token logic.')).toBeInTheDocument();
    });

    it('handles Team Directory search, department filter, and detail drawer in both employee and admin views', async () => {
      const user = userEvent.setup();
      const emp = renderEmployeeRoutes(['/employee/team']);

      expect(await screen.findByText('Ananya Kulkarni')).toBeInTheDocument();

      await user.click(screen.getByRole('combobox', { name: /Filter by department/i }));
      await user.click(await screen.findByRole('option', { name: 'Quality Engineering' }));

      await waitFor(() => {
        expect(screen.getByText('Neha Patwardhan')).toBeInTheDocument();
        expect(screen.queryByText('Aditi Sharma')).not.toBeInTheDocument();
      });

      await user.click(screen.getByRole('button', { name: 'Neha Patwardhan' }));
      const dialog = await screen.findByRole('dialog');
      expect(
        within(dialog).getByText('neha.patwardhan@friendship.example.com')
      ).toBeInTheDocument();
      expect(within(dialog).getByText(/QA Automation Lead/i)).toBeInTheDocument();
      emp.unmount();

      renderEmployeeRoutes(['/admin/team']);
      expect(await screen.findByText('Admin Workspace')).toBeInTheDocument();
      expect(await screen.findByText('Ananya Kulkarni')).toBeInTheDocument();
    });

    it('filters Employee Documents, opens preview dialog, and enforces download capability', async () => {
      const user = userEvent.setup();
      renderEmployeeRoutes(['/employee/documents']);

      expect(
        await screen.findByText('Payments Gateway Architecture Blueprint')
      ).toBeInTheDocument();
      expect(
        screen.getByRole('button', {
          name: /Download disabled for Diagnostic Portal Accessibility Checklist/i,
        })
      ).toBeDisabled();

      const previewButtons = screen.getAllByRole('button', { name: /Preview/i });
      await user.click(previewButtons[0]);

      const dialog = await screen.findByRole('dialog');
      expect(within(dialog).getByText(/PROJECT_TEAM_AUTHORIZED/i)).toBeInTheDocument();
    });

    it('supports Employee Notifications unread filtering, mark-read, and mark-all-read', async () => {
      const user = userEvent.setup();
      renderEmployeeRoutes(['/employee/notifications']);

      expect(await screen.findByText(/Unread: 2/i)).toBeInTheDocument();

      await user.click(screen.getByRole('button', { name: 'Unread Only' }));
      await waitFor(() => {
        expect(screen.queryByText(/Architecture Blueprint v2.1 shared/i)).not.toBeInTheDocument();
      });

      const markReadButtons = screen.getAllByRole('button', { name: /Mark as read/i });
      await user.click(markReadButtons[0]);

      expect(await screen.findByText(/Unread: 1/i)).toBeInTheDocument();

      await user.click(screen.getByRole('button', { name: /Mark all as read/i }));
      expect(await screen.findByText(/Unread: 0/i)).toBeInTheDocument();
    });

    it('updates Employee Profile and preferences cleanly', async () => {
      const user = userEvent.setup();
      renderEmployeeRoutes(['/employee/profile']);

      const locationInput = await screen.findByLabelText(/Work Location/i);
      await user.clear(locationInput);
      await user.type(locationInput, 'Bengaluru, India (Remote)');

      await user.click(screen.getByLabelText(/Receive daily workload digest email/i));
      await user.click(screen.getByRole('button', { name: /Save Profile/i }));

      expect(await screen.findByText(/Profile updated/i)).toBeInTheDocument();
      expect(screen.getByLabelText(/Work Location/i)).toHaveValue('Bengaluru, India (Remote)');
    });
  });

  describe('Server validation & error handling on Employee API endpoints', () => {
    it('maps server fieldErrors on Task Status update and Profile save', async () => {
      clearAllEmployeeEnvs();
      vi.stubEnv('VITE_EMPLOYEE_TASKS_ENDPOINT', '/api/v1/employee/tasks');
      vi.stubEnv('VITE_EMPLOYEE_PROFILE_ENDPOINT', '/api/v1/employee/profile');

      const user = userEvent.setup();

      vi.spyOn(http, 'get').mockImplementation(async (url) => {
        if (url === '/api/v1/employee/tasks/tsk-api-1') {
          return {
            data: {
              item: {
                id: 'tsk-api-1',
                title: 'API Task Validation Check',
                status: 'IN_PROGRESS',
                priority: 'HIGH',
                projectName: 'Core Platform',
                dueDate: '2026-12-22',
              },
              capabilities: { canChangeStatus: true, canComment: true },
            },
          };
        }
        if (url === '/api/v1/employee/profile') {
          return {
            data: {
              item: {
                id: 'emp-api-1',
                employeeCode: 'FS-900',
                name: 'Ananya Kulkarni',
                email: 'ananya@friendship.example.com',
                roleTitle: 'Senior Engineer',
                department: 'Engineering',
                phone: '+91 20 5550 1101',
                location: 'Pune',
                bio: 'Engineer',
                preferences: {
                  notifyTaskAssignments: true,
                  notifyDueDateReminders: true,
                  notifyProjectUpdates: true,
                  notifyDailyDigest: false,
                },
              },
            },
          };
        }
        return { data: {} };
      });

      vi.spyOn(http, 'patch').mockImplementation(async (url) => {
        if (url === '/api/v1/employee/tasks/tsk-api-1/status') {
          throw {
            status: 422,
            code: 'VALIDATION_ERROR',
            message: 'Transition to DONE requires QA sign-off.',
            fieldErrors: {
              status: 'Cannot move directly to DONE without QA verification.',
            },
          };
        }
        throw {
          status: 422,
          code: 'VALIDATION_ERROR',
          message: 'Profile validation failed.',
          fieldErrors: {
            phone: 'Enter a valid corporate phone extension.',
          },
        };
      });

      const taskRender = renderEmployeeRoutes(['/employee/tasks/tsk-api-1']);
      expect(
        await screen.findByRole('heading', { name: 'API Task Validation Check' })
      ).toBeInTheDocument();

      await user.selectOptions(screen.getByLabelText(/Task Status/i), 'REVIEW');
      await user.click(screen.getByRole('button', { name: /Update Status/i }));

      expect(
        await screen.findByText(/Transition to DONE requires QA sign-off/i)
      ).toBeInTheDocument();
      expect(
        screen.getByText(/Cannot move directly to DONE without QA verification/i)
      ).toBeInTheDocument();
      taskRender.unmount();

      renderEmployeeRoutes(['/employee/profile']);
      expect(await screen.findByLabelText(/Work Phone/i)).toBeInTheDocument();
      await user.click(screen.getByRole('button', { name: /Save Profile/i }));

      expect(await screen.findByText(/Profile validation failed/i)).toBeInTheDocument();
      expect(screen.getByText(/Enter a valid corporate phone extension/i)).toBeInTheDocument();
    });

    it('renders flat PagedResponse pagination and supports admin Team Directory member creation', async () => {
      clearAllEmployeeEnvs();
      vi.stubEnv('VITE_TEAM_ENDPOINT', '/team');

      const user = userEvent.setup();

      const getSpy = vi.spyOn(http, 'get').mockImplementation(async (url) => {
        if (url === '/team') {
          return {
            data: {
              items: [],
              page: 1,
              pageSize: 6,
              totalItems: 0,
              totalPages: 1,
              capabilities: { canManageTeam: true },
              filters: { departments: ['', 'Engineering'] },
            },
          };
        }
        if (url === '/team/assignees') {
          return {
            data: [
              {
                id: 7,
                name: 'Rohan Mehta',
                email: 'rohan@friendship.local',
                role: 'DEVELOPER',
                department: 'Engineering',
                jobTitle: 'Backend Engineer',
              },
            ],
          };
        }
        return { data: {} };
      });

      const postSpy = vi.spyOn(http, 'post').mockResolvedValueOnce({
        data: {
          item: {
            id: 1,
            userId: 7,
            employeeCode: 'EMP-7',
            name: 'Rohan Mehta',
            roleTitle: 'Backend Engineer',
            department: 'Engineering',
            email: 'rohan@friendship.local',
            availabilityStatus: 'AVAILABLE',
            skills: ['Java', 'Spring Boot'],
          },
          capabilities: { canManageTeam: true },
        },
      });

      renderEmployeeRoutes(['/admin/team']);

      expect(await screen.findByText(/No matching team members/i)).toBeInTheDocument();
      const addBtn = await screen.findByRole('button', { name: /Add \/ Update Member/i });
      await user.click(addBtn);

      const dialog = await screen.findByRole('dialog');
      const staffSelect = within(dialog).getByLabelText(/Staff Member/i);
      expect(
        await within(staffSelect).findByRole('option', { name: /Rohan Mehta/i })
      ).toBeInTheDocument();
      await user.selectOptions(staffSelect, '7');

      expect(within(dialog).getByLabelText(/Designation \/ Role Title/i)).toHaveValue(
        'Backend Engineer'
      );
      expect(within(dialog).getByLabelText(/Department/i)).toHaveValue('Engineering');

      await user.type(within(dialog).getByLabelText(/Skills/i), 'Java, Spring Boot');
      await user.click(within(dialog).getByRole('button', { name: /Save Team Profile/i }));

      await waitFor(() => {
        expect(postSpy).toHaveBeenCalledWith(
          '/team',
          expect.objectContaining({
            userId: 7,
            designation: 'Backend Engineer',
            department: 'Engineering',
            skills: ['Java', 'Spring Boot'],
          })
        );
      });
      expect(getSpy).toHaveBeenCalledWith('/team/assignees');
    });
  });
});
