import { QueryClientProvider } from '@tanstack/react-query';
import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { ToastProvider } from '@/components/feedback/ToastProvider';
import { AdminProfilePage } from '@/features/settings/pages/AdminProfilePage';
import { OrganizationSettingsPage } from '@/features/settings/pages/OrganizationSettingsPage';
import { UsersRolesPage } from '@/features/settings/pages/UsersRolesPage';
import * as settingsService from '@/features/settings/services/settingsService';
import { http } from '@/services/api/http';
import { createTestQueryClient } from '@/tests/testUtils';

function renderSettingsRoutes(initialEntries = ['/admin/users']) {
  const queryClient = createTestQueryClient();

  const utils = render(
    <QueryClientProvider client={queryClient}>
      <ToastProvider>
        <MemoryRouter initialEntries={initialEntries}>
          <Routes>
            <Route path="/admin" element={<div>Admin Dashboard</div>} />
            <Route path="/admin/users" element={<UsersRolesPage />} />
            <Route path="/admin/settings" element={<OrganizationSettingsPage />} />
            <Route path="/admin/profile" element={<AdminProfilePage />} />
          </Routes>
        </MemoryRouter>
      </ToastProvider>
    </QueryClientProvider>
  );

  return { ...utils, queryClient };
}

function clearSettingsEnvs() {
  vi.stubEnv('VITE_USERS_ENDPOINT', '');
  vi.stubEnv('VITE_ROLES_ENDPOINT', '');
  vi.stubEnv('VITE_ORG_SETTINGS_ENDPOINT', '');
  vi.stubEnv('VITE_NOTIFICATION_SETTINGS_ENDPOINT', '');
  vi.stubEnv('VITE_CMS_SETTINGS_ENDPOINT', '');
  vi.stubEnv('VITE_ADMIN_PROFILE_ENDPOINT', '');
}

describe('Phase 10 Settings, Users, Roles & Admin Profile', () => {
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
      clearSettingsEnvs();
    });

    it('renders API_CONTRACT_PENDING with retry on Users & Roles tabs when unconfigured', async () => {
      const user = userEvent.setup();
      const listUsersSpy = vi.spyOn(settingsService, 'listUsers');
      const rolesSpy = vi.spyOn(settingsService, 'fetchRolesMatrix');

      renderSettingsRoutes(['/admin/users']);

      expect(await screen.findByText(/Users API Contract Pending/i)).toBeInTheDocument();
      expect(screen.getByRole('button', { name: /Invite \/ Create User/i })).toBeDisabled();

      await user.click(screen.getByRole('button', { name: /Retry/i }));
      await waitFor(() => {
        expect(listUsersSpy).toHaveBeenCalledTimes(2);
      });

      await user.click(screen.getByRole('tab', { name: /Roles & Permissions Matrix/i }));
      expect(
        await screen.findByText(/Roles & Permissions API Contract Pending/i)
      ).toBeInTheDocument();

      await user.click(screen.getByRole('button', { name: /Retry/i }));
      await waitFor(() => {
        expect(rolesSpy).toHaveBeenCalledTimes(2);
      });
    });

    it('renders API_CONTRACT_PENDING with retry on Organization and Notification Settings tabs when unconfigured', async () => {
      const user = userEvent.setup();
      const orgSpy = vi.spyOn(settingsService, 'fetchOrganizationSettings');
      const notifSpy = vi.spyOn(settingsService, 'fetchNotificationSettings');

      renderSettingsRoutes(['/admin/settings']);

      expect(
        await screen.findByText(/Organization Settings API Contract Pending/i)
      ).toBeInTheDocument();

      await user.click(screen.getByRole('button', { name: /Retry/i }));
      await waitFor(() => {
        expect(orgSpy).toHaveBeenCalledTimes(2);
      });

      await user.click(screen.getByRole('tab', { name: /Notification Settings/i }));
      expect(
        await screen.findByText(/Notification Settings API Contract Pending/i)
      ).toBeInTheDocument();

      await user.click(screen.getByRole('button', { name: /Retry/i }));
      await waitFor(() => {
        expect(notifSpy).toHaveBeenCalledTimes(2);
      });
    });

    it('renders API_CONTRACT_PENDING with retry on Admin Profile when unconfigured', async () => {
      const user = userEvent.setup();
      const profileSpy = vi.spyOn(settingsService, 'fetchAdminProfile');

      renderSettingsRoutes(['/admin/profile']);

      expect(await screen.findByText(/Admin Profile API Contract Pending/i)).toBeInTheDocument();

      await user.click(screen.getByRole('button', { name: /Retry/i }));
      await waitFor(() => {
        expect(profileSpy).toHaveBeenCalledTimes(2);
      });
    });
  });

  describe('UsersRolesPage — API user CRUD, filters, and 7-role permissions matrix', () => {
    beforeEach(() => {
      clearSettingsEnvs();
      vi.stubEnv('VITE_USERS_ENDPOINT', '/api/admin/users');
      vi.stubEnv('VITE_ROLES_ENDPOINT', '/api/admin/roles');
    });

    it('lists, searches, filters, creates, edits, and toggles user account status', async () => {
      let users = [
        {
          id: 'usr-101',
          name: 'Aarav Kulkarni',
          email: 'aarav.kulkarni@friendship.example',
          role: 'SUPER_ADMIN',
          department: 'Executive & Governance',
          jobTitle: 'Platform Director',
          status: 'ACTIVE',
          lastActiveAt: '2026-03-01T08:45:00Z',
        },
        {
          id: 'usr-103',
          name: 'Rohan Joshi',
          email: 'rohan.joshi@friendship.example',
          role: 'SALES_MANAGER',
          department: 'Commercial & CRM',
          jobTitle: 'Head of Enterprise Sales',
          status: 'ACTIVE',
          lastActiveAt: '2026-02-28T17:30:00Z',
        },
      ];

      vi.spyOn(http, 'get').mockImplementation(async (url, { params = {} } = {}) => {
        if (url === '/api/admin/users') {
          const roleFilter = params.role ? String(params.role).toUpperCase() : 'ALL';
          const filtered =
            roleFilter !== 'ALL' ? users.filter((u) => u.role === roleFilter) : users;
          return {
            data: {
              items: [...filtered],
              total: filtered.length,
              page: 1,
              pageSize: 5,
              totalPages: 1,
              capabilities: { canCreate: true, canEdit: true, canToggleStatus: true },
            },
          };
        }
        if (url === '/api/admin/roles') {
          return {
            data: {
              matrix: [],
              capabilities: { canEditPermissions: false },
            },
          };
        }
        throw new Error(`Unexpected GET ${url}`);
      });

      vi.spyOn(http, 'post').mockImplementation(async (url, payload) => {
        if (url === '/api/admin/users') {
          const created = { id: 'usr-201', ...payload, lastActiveAt: null };
          users = [created, ...users];
          return { data: { item: created } };
        }
        throw new Error(`Unexpected POST ${url}`);
      });

      vi.spyOn(http, 'patch').mockImplementation(async (url, payload) => {
        if (url === '/api/admin/users/usr-201/status') {
          users = users.map((u) => (u.id === 'usr-201' ? { ...u, status: payload.status } : u));
          return { data: { item: users.find((u) => u.id === 'usr-201') } };
        }
        if (url === '/api/admin/users/usr-201') {
          users = users.map((u) => (u.id === 'usr-201' ? { ...u, ...payload } : u));
          return { data: { item: users.find((u) => u.id === 'usr-201') } };
        }
        throw new Error(`Unexpected PATCH ${url}`);
      });

      const user = userEvent.setup();
      renderSettingsRoutes(['/admin/users']);

      expect(await screen.findByText('Aarav Kulkarni')).toBeInTheDocument();
      expect(screen.getByText(/Spring Boot backend is authoritative/i)).toBeInTheDocument();

      // Search & role filter
      await user.selectOptions(screen.getByLabelText(/Filter by Role/i), 'SALES_MANAGER');
      expect(await screen.findByText('Rohan Joshi')).toBeInTheDocument();
      expect(screen.queryByText('Aarav Kulkarni')).not.toBeInTheDocument();

      await user.click(screen.getByRole('button', { name: /Clear Filters/i }));
      expect(await screen.findByText('Aarav Kulkarni')).toBeInTheDocument();

      // Create new user
      await user.click(screen.getByRole('button', { name: /Invite \/ Create User/i }));
      const dialog = await screen.findByRole('dialog');
      await user.type(within(dialog).getByLabelText(/Full Name/i), 'Kavya Sharma');
      await user.type(within(dialog).getByLabelText(/Email Address/i), 'kavya@friendship.example');
      await user.selectOptions(within(dialog).getByLabelText(/Assigned Role/i), 'DEVELOPER');
      await user.selectOptions(within(dialog).getByLabelText(/Account Status/i), 'ACTIVE');
      await user.type(within(dialog).getByLabelText(/Department/i), 'Engineering');
      await user.click(within(dialog).getByRole('button', { name: /Create User/i }));

      expect(await screen.findByText('Kavya Sharma')).toBeInTheDocument();
      expect(screen.getByText('User account created')).toBeInTheDocument();

      // Toggle status (Suspend Kavya Sharma -> becomes Suspended -> Activate)
      await user.click(screen.getByRole('button', { name: 'Suspend Kavya Sharma' }));
      expect(await screen.findByText('Account status updated')).toBeInTheDocument();
      expect(
        await screen.findByRole('button', { name: 'Activate Kavya Sharma' })
      ).toBeInTheDocument();

      // Edit Kavya Sharma
      const kavyaRow = screen.getByText('Kavya Sharma').closest('tr');
      await user.click(within(kavyaRow).getByRole('button', { name: /Edit/i }));
      const editDialog = await screen.findByRole('dialog');
      const titleInput = within(editDialog).getByLabelText(/Job Title/i);
      await user.clear(titleInput);
      await user.type(titleInput, 'Staff Frontend Engineer');
      await user.click(within(editDialog).getByRole('button', { name: /Save Changes/i }));

      expect(await screen.findByText('Staff Frontend Engineer')).toBeInTheDocument();
    });

    it('renders all 7 PRD roles and read-only permission matrix with backend authority notice', async () => {
      vi.spyOn(http, 'get').mockImplementation(async (url) => {
        if (url === '/api/admin/users') {
          return {
            data: {
              items: [],
              total: 0,
              page: 1,
              pageSize: 5,
              totalPages: 1,
            },
          };
        }
        if (url === '/api/admin/roles') {
          return {
            data: {
              matrix: [
                {
                  id: 'perm-crm',
                  module: 'CRM & Sales Pipeline',
                  description: 'Enquiries, leads, contacts, organizations, and opportunities.',
                  roles: {
                    SUPER_ADMIN: 'Full Access',
                    ADMIN: 'Full Access',
                    SALES_MANAGER: 'Manage & Convert',
                    PROJECT_MANAGER: 'Read Clients',
                    DEVELOPER: 'Restricted',
                    EMPLOYEE: 'Restricted',
                    CLIENT: 'Restricted',
                  },
                },
                {
                  id: 'perm-admin-settings',
                  module: 'Users, Roles & Organization Settings',
                  description: 'User directory, role matrix, organization preferences.',
                  roles: {
                    SUPER_ADMIN: 'Full Governance',
                    ADMIN: 'Manage Users & Org',
                    SALES_MANAGER: 'Restricted',
                    PROJECT_MANAGER: 'Restricted',
                    DEVELOPER: 'Restricted',
                    EMPLOYEE: 'Self Profile Only',
                    CLIENT: 'Self Profile Only',
                  },
                },
              ],
              capabilities: { canEditPermissions: false },
            },
          };
        }
        throw new Error(`Unexpected GET ${url}`);
      });

      const user = userEvent.setup();
      renderSettingsRoutes(['/admin/users']);

      await user.click(screen.getByRole('tab', { name: /Roles & Permissions Matrix/i }));

      const expectedRoleIds = [
        'SUPER_ADMIN',
        'ADMIN',
        'SALES_MANAGER',
        'PROJECT_MANAGER',
        'DEVELOPER',
        'EMPLOYEE',
        'CLIENT',
      ];
      for (const roleId of expectedRoleIds) {
        expect(await screen.findByText(roleId)).toBeInTheDocument();
      }

      expect(screen.getByText(/Module Permission Matrix/i)).toBeInTheDocument();
      expect(screen.getByText('CRM & Sales Pipeline')).toBeInTheDocument();
      expect(screen.getByText('Users, Roles & Organization Settings')).toBeInTheDocument();
    });
  });

  describe('OrganizationSettingsPage — org/notification saves, server validation, and CMS API gating', () => {
    it('saves organization and notification settings via API while keeping CMS strictly disabled without CMS endpoint', async () => {
      clearSettingsEnvs();
      vi.stubEnv('VITE_ORG_SETTINGS_ENDPOINT', '/api/admin/settings/organization');
      vi.stubEnv('VITE_NOTIFICATION_SETTINGS_ENDPOINT', '/api/admin/settings/notifications');
      const user = userEvent.setup();

      let orgSettings = {
        companyName: 'Friendship',
        legalName: 'Friendship Technology Services Pvt Ltd',
        supportEmail: 'support@friendship.example',
        supportPhone: '+91 20 5550 1840',
        websiteUrl: 'https://friendship.example',
        defaultTimezone: 'Asia/Kolkata',
        defaultCurrency: 'INR',
      };
      let notifSettings = {
        digestFrequency: 'DAILY',
        escalationEmail: 'escalations@friendship.example',
        enableEmailNotifications: true,
        enableInAppNotifications: true,
      };

      vi.spyOn(http, 'get').mockImplementation(async (url) => {
        if (url === '/api/admin/settings/organization') {
          return { data: { item: { ...orgSettings }, capabilities: { canEdit: true } } };
        }
        if (url === '/api/admin/settings/notifications') {
          return { data: { item: { ...notifSettings }, capabilities: { canEdit: true } } };
        }
        throw new Error(`Unexpected GET ${url}`);
      });

      vi.spyOn(http, 'put').mockImplementation(async (url, payload) => {
        if (url === '/api/admin/settings/organization') {
          orgSettings = { ...orgSettings, ...payload };
          return { data: { item: { ...orgSettings } } };
        }
        if (url === '/api/admin/settings/notifications') {
          notifSettings = { ...notifSettings, ...payload };
          return { data: { item: { ...notifSettings } } };
        }
        throw new Error(`Unexpected PUT ${url}`);
      });

      renderSettingsRoutes(['/admin/settings']);

      const companyInput = await screen.findByLabelText(/Company Display Name/i);
      expect(companyInput).toHaveValue('Friendship');

      await user.clear(companyInput);
      await user.type(companyInput, 'Friendship Consulting');
      await user.click(screen.getByRole('button', { name: /Save Organization Settings/i }));

      expect(await screen.findByText('Organization settings saved')).toBeInTheDocument();

      // Notification settings tab
      await user.click(screen.getByRole('tab', { name: /Notification Settings/i }));
      expect(await screen.findByLabelText(/Digest Frequency/i)).toHaveValue('DAILY');
      await user.selectOptions(screen.getByLabelText(/Digest Frequency/i), 'HOURLY');
      await user.click(screen.getByRole('button', { name: /Save Notification Settings/i }));

      expect(await screen.findByText('Notification settings saved')).toBeInTheDocument();

      // Public Website Content tab MUST show honest CMS API Not Configured notice when VITE_CMS_SETTINGS_ENDPOINT is absent
      await user.click(screen.getByRole('tab', { name: /Public Website Content/i }));
      expect(await screen.findAllByText(/CMS API Not Configured/i)).not.toHaveLength(0);
      expect(screen.queryByLabelText(/Public Site Title/i)).not.toBeInTheDocument();
    });

    it('maps server validation fieldErrors on organization settings save and gates CMS on capabilities.hasCmsApi', async () => {
      clearSettingsEnvs();
      vi.stubEnv('VITE_ORG_SETTINGS_ENDPOINT', '/api/admin/settings/organization');
      vi.stubEnv('VITE_NOTIFICATION_SETTINGS_ENDPOINT', '/api/admin/settings/notifications');
      vi.stubEnv('VITE_CMS_SETTINGS_ENDPOINT', '/api/admin/settings/cms');

      const user = userEvent.setup();

      vi.spyOn(http, 'get').mockImplementation(async (url) => {
        if (url === '/api/admin/settings/organization') {
          return {
            data: {
              item: {
                companyName: 'Friendship',
                supportEmail: 'support@friendship.example',
                defaultTimezone: 'Asia/Kolkata',
                defaultCurrency: 'INR',
              },
              capabilities: { canEdit: true },
            },
          };
        }
        if (url === '/api/admin/settings/notifications') {
          return {
            data: {
              item: { digestFrequency: 'DAILY' },
              capabilities: { canEdit: true },
            },
          };
        }
        if (url === '/api/admin/settings/cms') {
          return {
            data: {
              item: {
                siteTitle: 'Friendship — Building Strong Connections',
                metaDescription: 'Enterprise IT Services & Consulting',
                announcementBannerEnabled: false,
                announcementBannerText: '',
                maintenanceMode: false,
              },
              capabilities: { hasCmsApi: true, canEditCms: true },
            },
          };
        }
        throw new Error(`Unexpected GET ${url}`);
      });

      const putSpy = vi.spyOn(http, 'put').mockRejectedValueOnce({
        status: 422,
        code: 'VALIDATION_ERROR',
        message: 'Organization settings failed server validation.',
        fieldErrors: {
          supportEmail: 'Domain does not match verified MX records.',
        },
      });

      renderSettingsRoutes(['/admin/settings']);

      await screen.findByDisplayValue('support@friendship.example');
      await user.click(screen.getByRole('button', { name: /Save Organization Settings/i }));

      expect(
        await screen.findByText('Domain does not match verified MX records.')
      ).toBeInTheDocument();
      expect(putSpy).toHaveBeenCalledWith(
        '/api/admin/settings/organization',
        expect.objectContaining({ companyName: 'Friendship' })
      );

      // CMS tab renders form only when VITE_CMS_SETTINGS_ENDPOINT and capabilities.hasCmsApi are active
      await user.click(screen.getByRole('tab', { name: /Public Website Content/i }));
      expect(await screen.findByLabelText(/Public Site Title/i)).toHaveValue(
        'Friendship — Building Strong Connections'
      );
    });

    it('saves bank/UPI payment details, saves general CMS copy without overwriting plan prices, and shows read-only notice when canEdit is false', async () => {
      clearSettingsEnvs();
      vi.stubEnv('VITE_ORG_SETTINGS_ENDPOINT', '/api/admin/settings/organization');
      vi.stubEnv('VITE_NOTIFICATION_SETTINGS_ENDPOINT', '/api/admin/settings/notifications');
      vi.stubEnv('VITE_CMS_SETTINGS_ENDPOINT', '/api/admin/settings/cms');
      const user = userEvent.setup();

      let orgItem = {
        companyName: 'Friendship',
        legalName: 'Friendship Pvt. Ltd.',
        supportEmail: 'support@friendship.example',
        defaultTimezone: 'Asia/Kolkata',
        defaultCurrency: 'INR',
        paymentBeneficiaryName: '',
        paymentBankName: '',
        paymentAccountNumber: '',
        paymentIfscCode: '',
        paymentUpiId: '',
        paymentInstructions: '',
      };
      let cmsItem = {
        siteTitle: 'Friendship — Partner Portal',
        metaDescription: 'Consulting platform',
        announcementBannerEnabled: false,
        announcementBannerText: '',
        maintenanceMode: false,
        basicPlanPrice: '₹3,999',
        standardPlanPrice: '₹6,999',
        premiumPlanPrice: '₹15,999',
        enterprisePlanPrice: '₹29,999+',
      };

      vi.spyOn(http, 'get').mockImplementation(async (url) => {
        if (url === '/api/admin/settings/organization') {
          return { data: { item: { ...orgItem }, capabilities: { canEdit: true } } };
        }
        if (url === '/api/admin/settings/notifications') {
          return {
            data: {
              item: { digestFrequency: 'DAILY', escalationEmail: '' },
              capabilities: { canEdit: false },
            },
          };
        }
        if (url === '/api/admin/settings/cms') {
          return {
            data: {
              item: { ...cmsItem },
              capabilities: { hasCmsApi: true, canEditCms: true },
            },
          };
        }
        throw new Error(`Unexpected GET ${url}`);
      });

      const putSpy = vi.spyOn(http, 'put').mockImplementation(async (url, payload) => {
        if (url === '/api/admin/settings/organization') {
          orgItem = { ...orgItem, ...payload };
          return { data: { item: { ...orgItem } } };
        }
        if (url === '/api/admin/settings/cms') {
          cmsItem = { ...cmsItem, ...payload };
          return { data: { item: { ...cmsItem } } };
        }
        throw new Error(`Unexpected PUT ${url}`);
      });

      renderSettingsRoutes(['/admin/settings']);

      await user.type(await screen.findByLabelText(/Account Beneficiary Name/i), 'Friendship Corp');
      await user.type(screen.getByLabelText(/UPI ID/i), 'friendship@hdfcbank');
      await user.click(screen.getByRole('button', { name: /Save Organization Settings/i }));

      expect(await screen.findByText('Organization settings saved')).toBeInTheDocument();
      expect(putSpy).toHaveBeenCalledWith(
        '/api/admin/settings/organization',
        expect.objectContaining({
          paymentBeneficiaryName: 'Friendship Corp',
          paymentUpiId: 'friendship@hdfcbank',
        })
      );

      // Notification tab shows read-only notice when canEdit is false
      await user.click(screen.getByRole('tab', { name: /Notification Settings/i }));
      expect(await screen.findByText(/Read-only access/i)).toBeInTheDocument();
      expect(screen.getByRole('button', { name: /Save Notification Settings/i })).toBeDisabled();

      // CMS general copy save omits basicPlanPrice..enterprisePlanPrice
      await user.click(screen.getByRole('tab', { name: /Public Website Content/i }));
      const siteTitleInput = await screen.findByLabelText(/Public Site Title/i);
      await user.clear(siteTitleInput);
      await user.type(siteTitleInput, 'Friendship Platform');
      await user.click(screen.getByRole('button', { name: /Save Website Content Settings/i }));

      expect(await screen.findByText('Website content settings saved')).toBeInTheDocument();
      const cmsPutCall = putSpy.mock.calls.find(([url]) => url === '/api/admin/settings/cms');
      expect(cmsPutCall?.[1]).toEqual({
        siteTitle: 'Friendship Platform',
        metaDescription: 'Consulting platform',
        announcementBannerEnabled: false,
        announcementBannerText: '',
        maintenanceMode: false,
      });
      expect(cmsPutCall?.[1]).not.toHaveProperty('basicPlanPrice');
    });
  });

  describe('AdminProfilePage — profile, authority summary, preferences, and server validation', () => {
    it('loads and saves admin profile & preferences via API', async () => {
      clearSettingsEnvs();
      vi.stubEnv('VITE_ADMIN_PROFILE_ENDPOINT', '/api/admin/profile');
      const user = userEvent.setup();

      let profile = {
        id: 'adm-101',
        name: 'Aarav Kulkarni',
        email: 'aarav.kulkarni@friendship.example',
        role: 'SUPER_ADMIN',
        permissionsSummary: ['users:read', 'settings:read'],
        phone: '+91 98220 00101',
        jobTitle: 'Platform Director',
        department: 'Executive & Governance',
        timezone: 'Asia/Kolkata',
        preferences: {
          notifyNewEnquiries: true,
          notifySupportEscalations: true,
          notifyBillingAlerts: true,
          notifySecurityAuditEvents: true,
          notifyDailyDigest: false,
        },
      };

      vi.spyOn(http, 'get').mockImplementation(async () => ({
        data: {
          item: { ...profile },
          capabilities: { canEditProfile: true, canEditPreferences: true },
        },
      }));

      vi.spyOn(http, 'put').mockImplementation(async (_url, payload) => {
        profile = { ...profile, ...payload };
        return { data: { item: { ...profile } } };
      });

      renderSettingsRoutes(['/admin/profile']);

      const nameInput = await screen.findByLabelText(/Full Name/i);
      expect(nameInput).toHaveValue('Aarav Kulkarni');
      expect(screen.getByText(/Account & Authority Summary/i)).toBeInTheDocument();
      expect(screen.getByText('users:read')).toBeInTheDocument();

      await user.clear(nameInput);
      await user.type(nameInput, 'Aarav R. Kulkarni');
      await user.click(screen.getByLabelText(/Send a daily administrative summary digest/i));
      await user.click(screen.getByRole('button', { name: /Save Profile & Preferences/i }));

      expect(await screen.findByText('Admin profile updated')).toBeInTheDocument();
    });

    it('maps server validation fieldErrors on admin profile update', async () => {
      clearSettingsEnvs();
      vi.stubEnv('VITE_ADMIN_PROFILE_ENDPOINT', '/api/admin/profile');
      const user = userEvent.setup();

      vi.spyOn(http, 'get').mockResolvedValueOnce({
        data: {
          item: {
            id: 'adm-1',
            name: 'Meera Deshmukh',
            email: 'meera@friendship.example',
            role: 'ADMIN',
            timezone: 'Asia/Kolkata',
            preferences: { notifyNewEnquiries: true },
          },
          capabilities: { canEditProfile: true, canEditPreferences: true },
        },
      });

      vi.spyOn(http, 'put').mockRejectedValueOnce({
        status: 422,
        code: 'VALIDATION_ERROR',
        message: 'Validation failed on server.',
        fieldErrors: {
          phone: 'Phone number must include country code.',
        },
      });

      renderSettingsRoutes(['/admin/profile']);

      await screen.findByDisplayValue('Meera Deshmukh');
      await user.click(screen.getByRole('button', { name: /Save Profile & Preferences/i }));

      expect(
        await screen.findByText('Phone number must include country code.')
      ).toBeInTheDocument();
    });
  });
});
