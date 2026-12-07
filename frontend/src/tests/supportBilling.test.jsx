import { QueryClientProvider } from '@tanstack/react-query';
import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { ToastProvider } from '@/components/feedback/ToastProvider';
import { BillingOverviewPage } from '@/features/billing/pages/BillingOverviewPage';
import { InvoiceDetailPage } from '@/features/billing/pages/InvoiceDetailPage';
import { SupportTicketDetailPage } from '@/features/support/pages/SupportTicketDetailPage';
import { SupportTicketsPage } from '@/features/support/pages/SupportTicketsPage';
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

function renderSupportBillingRoutes(initialEntries = ['/admin/support']) {
  const queryClient = createTestQueryClient();
  const utils = render(
    <QueryClientProvider client={queryClient}>
      <ToastProvider>
        <MemoryRouter initialEntries={initialEntries}>
          <Routes>
            <Route path="/admin/support" element={<SupportTicketsPage />} />
            <Route path="/admin/support/:id" element={<SupportTicketDetailPage />} />
            <Route path="/admin/billing" element={<BillingOverviewPage />} />
            <Route path="/admin/billing/invoices/:id" element={<InvoiceDetailPage />} />
          </Routes>
        </MemoryRouter>
      </ToastProvider>
    </QueryClientProvider>
  );
  return { ...utils, queryClient };
}

function clearSupportBillingEnvs() {
  vi.stubEnv('VITE_SUPPORT_TICKETS_ENDPOINT', '');
  vi.stubEnv('VITE_BILLING_INVOICES_ENDPOINT', '');
  vi.stubEnv('VITE_BILLING_PAYMENTS_ENDPOINT', '');
}

const TEST_STAFF_DIRECTORY = [
  { id: 'staff-1', name: 'Ananya Kulkarni', role: 'ADMIN', department: 'Operations' },
  { id: 'staff-2', name: 'Vikram Nair', role: 'PROJECT_MANAGER', department: 'Cloud & Delivery' },
  { id: 'staff-3', name: 'Priya Deshmukh', role: 'DEVELOPER', department: 'Platform Engineering' },
];

function createSampleTickets() {
  return [
    {
      id: 'sup-901',
      ticketNumber: 'SUP-2026-0901',
      subject: 'Staging SSO callback URL needs updated production domain',
      description: 'Need updated callback allow-list applied before UAT.',
      category: 'Access & Security',
      clientName: 'Sahyadri Precision Systems',
      contactName: 'Rohan Deshmukh',
      projectName: 'Client Portal Phase 2',
      status: 'IN_PROGRESS',
      priority: 'HIGH',
      assigneeId: 'staff-2',
      assigneeName: 'Vikram Nair',
      assigneeRole: 'PROJECT_MANAGER',
      createdAt: '2026-12-01T09:15:00Z',
      updatedAt: '2026-12-04T14:30:00Z',
      clientMessages: [
        {
          id: 'cm-901-2',
          authorName: 'Vikram Nair',
          authorRole: 'STAFF',
          message:
            'We have updated the staging allow-list and deployed the configuration for testing.',
          createdAt: '2026-12-04T14:30:00Z',
          messageType: 'CLIENT_REPLY',
          visibility: 'CLIENT_VISIBLE',
        },
      ],
      internalNotes: [
        {
          id: 'in-901-1',
          authorName: 'Priya Deshmukh',
          authorRole: 'DEVELOPER',
          note: 'Internal DevOps check: verified IdP metadata XML fingerprint and rotated staging client secret.',
          createdAt: '2026-12-03T11:00:00Z',
          messageType: 'INTERNAL_NOTE',
          visibility: 'INTERNAL_ONLY',
        },
      ],
      capabilities: {
        canReplyClient: true,
        canAddInternalNote: true,
        canAssign: true,
        canUpdateStatus: true,
        canUpdatePriority: true,
      },
    },
    {
      id: 'sup-902',
      ticketNumber: 'SUP-2026-0902',
      subject: 'Webhook retry threshold tuning for ERP inventory sync',
      clientName: 'Deccan Freight & Warehousing',
      projectName: 'ERP Webhook Integration',
      status: 'OPEN',
      priority: 'URGENT',
      assigneeId: '',
      assigneeName: 'Unassigned',
      updatedAt: '2026-12-05T08:10:00Z',
      clientMessages: [],
      internalNotes: [],
    },
    {
      id: 'sup-903',
      ticketNumber: 'SUP-2026-0903',
      subject: 'Clarification on Milestone 2 invoice GST SAC code',
      clientName: 'Sahyadri Precision Systems',
      projectName: 'Client Portal Phase 2',
      status: 'WAITING_ON_CLIENT',
      priority: 'MEDIUM',
      assigneeId: 'staff-1',
      assigneeName: 'Ananya Kulkarni',
      updatedAt: '2026-12-02T16:00:00Z',
      clientMessages: [],
      internalNotes: [],
    },
    {
      id: 'sup-904',
      ticketNumber: 'SUP-2026-0904',
      subject: 'Provision QA reviewer accounts for mobile beta',
      clientName: 'Narmada FinServe Ltd.',
      status: 'RESOLVED',
      priority: 'LOW',
      assigneeId: 'staff-1',
      assigneeName: 'Ananya Kulkarni',
      updatedAt: '2026-11-26T12:40:00Z',
      clientMessages: [],
      internalNotes: [],
    },
    {
      id: 'sup-905',
      ticketNumber: 'SUP-2026-0905',
      subject: 'Scheduled maintenance window notice for Kubernetes cluster',
      clientName: 'Konkan Marine Analytics',
      status: 'OPEN',
      priority: 'HIGH',
      assigneeId: 'staff-3',
      assigneeName: 'Priya Deshmukh',
      updatedAt: '2026-12-04T09:00:00Z',
      clientMessages: [],
      internalNotes: [],
    },
    {
      id: 'sup-906',
      ticketNumber: 'SUP-2026-0906',
      subject: 'Archive legacy SFTP transfer keys after cloud migration',
      clientName: 'Godavari Logistics',
      status: 'CLOSED',
      priority: 'LOW',
      assigneeId: 'staff-2',
      assigneeName: 'Vikram Nair',
      updatedAt: '2026-11-14T18:00:00Z',
      clientMessages: [],
      internalNotes: [],
    },
  ];
}

function createSampleInvoices() {
  return [
    {
      id: 'inv-801',
      invoiceNumber: 'INV-2026-0801',
      title: 'Milestone 1 — Discovery & Architecture Sign-Off',
      clientName: 'Sahyadri Precision Systems',
      issueDate: '2026-10-15',
      dueDate: '2026-10-30',
      currency: 'INR',
      subtotal: 500000,
      discountTotal: 0,
      taxTotal: 90000,
      grandTotal: 590000,
      paidAmount: 590000,
      balanceDue: 0,
      paymentStatus: 'PAID',
      totalsSource: 'Backend authoritative',
      document: { fileName: 'INV-2026-0801.pdf', mimeType: 'application/pdf' },
      capabilities: { canPreview: true, canDownload: true, canPrint: true },
    },
    {
      id: 'inv-802',
      invoiceNumber: 'INV-2026-0802',
      title: 'Milestone 2 — Core Portal Delivery & Staging Release',
      clientName: 'Sahyadri Precision Systems',
      projectName: 'Client Portal Phase 2',
      contractNumber: 'MSA-2026-014',
      quotationNumber: 'QT-2026-0501',
      issueDate: '2026-11-20',
      dueDate: '2026-12-20',
      currency: 'INR',
      subtotal: 750000,
      discountTotal: 20339,
      taxTotal: 130339,
      grandTotal: 860000,
      paidAmount: 430000,
      balanceDue: 430000,
      paymentStatus: 'PARTIALLY_PAID',
      totalsSource: 'Backend authoritative',
      items: [
        {
          id: 'ili-802-1',
          itemName: 'Core Portal Engineering Sprints (1-2)',
          description: 'Role-based portals, document vault, and approval workflows',
          quantity: 2,
          unitPrice: 375000,
          lineSubtotal: 750000,
          lineDiscount: 20339,
          lineTax: 130339,
          lineTotal: 860000,
        },
      ],
      paymentRecords: [
        {
          id: 'pay-702',
          receiptNumber: 'RCPT-2026-702',
          referenceNumber: 'UTR-ICICI-550192',
          invoiceId: 'inv-802',
          invoiceNumber: 'INV-2026-0802',
          clientName: 'Sahyadri Precision Systems',
          paidAt: '2026-11-28T09:45:00Z',
          amount: 430000,
          currency: 'INR',
          paymentMethodLabel: 'RTGS Corporate Transfer',
          status: 'RECONCILED',
          receiptIssuedAt: '2026-11-28T10:15:00Z',
          receiptIssuedBy: 'Friendship Finance Desk',
          receiptFileName: 'RCPT-2026-702.pdf',
          capabilities: { canDownloadReceipt: true, canPrintReceipt: false },
        },
      ],
      document: { fileName: 'INV-2026-0802.pdf', mimeType: 'application/pdf' },
      capabilities: { canPreview: true, canDownload: false, canPrint: true },
    },
    {
      id: 'inv-803',
      invoiceNumber: 'INV-2026-0803',
      title: 'ERP Webhook Integration — Sprint 1 Billing',
      clientName: 'Deccan Freight & Warehousing',
      issueDate: '2026-11-05',
      dueDate: '2026-11-25',
      currency: 'INR',
      grandTotal: 377600,
      paidAmount: 0,
      balanceDue: 377600,
      paymentStatus: 'OVERDUE',
      capabilities: { canPreview: true, canDownload: false, canPrint: false },
    },
    {
      id: 'inv-804',
      invoiceNumber: 'INV-2026-0804',
      title: 'Cloud Infrastructure Security Hardening',
      clientName: 'Narmada FinServe Ltd.',
      issueDate: '2026-12-01',
      dueDate: '2026-12-16',
      currency: 'USD',
      grandTotal: 31300,
      paidAmount: 31300,
      balanceDue: 0,
      paymentStatus: 'PAID',
      capabilities: { canPreview: true, canDownload: true, canPrint: true },
    },
    {
      id: 'inv-805',
      invoiceNumber: 'INV-2026-0805',
      title: 'Q4 Managed Cloud Reliability Retainer',
      clientName: 'Konkan Marine Analytics',
      issueDate: '2026-12-02',
      dueDate: '2026-12-22',
      currency: 'INR',
      grandTotal: 201780,
      paidAmount: 0,
      balanceDue: 201780,
      paymentStatus: 'UNPAID',
      capabilities: { canPreview: true, canDownload: true, canPrint: false },
    },
    {
      id: 'inv-806',
      invoiceNumber: 'INV-2026-0806',
      title: 'Data Lake Modernization — Advisory Workshop',
      clientName: 'Godavari Logistics',
      issueDate: '2026-11-12',
      dueDate: '2026-11-27',
      currency: 'INR',
      grandTotal: 177000,
      paidAmount: 177000,
      balanceDue: 0,
      paymentStatus: 'PAID',
      capabilities: { canPreview: true, canDownload: true, canPrint: true },
    },
  ];
}

describe('Phase 9 Admin Support & Billing', () => {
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
      clearSupportBillingEnvs();
    });

    it('renders API_CONTRACT_PENDING with working retry across Support list, Support detail, Billing tabs, and Invoice detail', async () => {
      const user = userEvent.setup();

      const supportList = renderSupportBillingRoutes(['/admin/support']);
      expect(await screen.findByText(/Admin Support API Contract Pending/i)).toBeInTheDocument();
      const supportRetry = screen.getByRole('button', { name: /Try again/i });
      expect(supportRetry).toBeInTheDocument();
      await user.click(supportRetry);
      expect(await screen.findByText(/Admin Support API Contract Pending/i)).toBeInTheDocument();
      supportList.unmount();

      const supportDetail = renderSupportBillingRoutes(['/admin/support/sup-901']);
      expect(
        await screen.findByText(/Admin Support Ticket API Contract Pending/i)
      ).toBeInTheDocument();
      expect(screen.getByRole('button', { name: /Try again/i })).toBeInTheDocument();
      supportDetail.unmount();

      const billingOverview = renderSupportBillingRoutes(['/admin/billing']);
      expect(await screen.findByText(/Billing Invoices API Contract Pending/i)).toBeInTheDocument();
      expect(screen.getByRole('button', { name: /Try again/i })).toBeInTheDocument();

      await user.click(screen.getByRole('tab', { name: /Payment Records/i }));
      expect(await screen.findByText(/Billing Payments API Contract Pending/i)).toBeInTheDocument();
      expect(screen.getByRole('button', { name: /Try again/i })).toBeInTheDocument();
      billingOverview.unmount();

      const invoiceDetail = renderSupportBillingRoutes(['/admin/billing/invoices/inv-801']);
      expect(await screen.findByText(/Invoice Detail API Contract Pending/i)).toBeInTheDocument();
      expect(screen.getByRole('button', { name: /Try again/i })).toBeInTheDocument();
      invoiceDetail.unmount();
    });
  });

  describe('Admin Support Queue & Detail (API & Privacy Separation)', () => {
    beforeEach(() => {
      clearSupportBillingEnvs();
      vi.stubEnv('VITE_SUPPORT_TICKETS_ENDPOINT', '/api/v1/admin/support/tickets');
    });

    it('lists, filters, clears filters, and paginates support tickets via API', async () => {
      const tickets = createSampleTickets();
      vi.spyOn(http, 'get').mockImplementation(async (url) => {
        const parsedUrl = new URL(url, 'http://localhost');
        const search = (parsedUrl.searchParams.get('search') || '').toLowerCase();
        const status = parsedUrl.searchParams.get('status') || 'ALL';
        const page = Math.max(1, Number(parsedUrl.searchParams.get('page')) || 1);
        const pageSize = Math.max(1, Number(parsedUrl.searchParams.get('pageSize')) || 5);

        const filtered = tickets.filter((ticket) => {
          if (status !== 'ALL' && ticket.status !== status) return false;
          if (!search) return true;
          return [ticket.ticketNumber, ticket.subject, ticket.clientName]
            .join(' ')
            .toLowerCase()
            .includes(search);
        });
        const start = (page - 1) * pageSize;

        return {
          data: {
            items: filtered.slice(start, start + pageSize),
            page,
            pageSize,
            total: filtered.length,
            totalPages: Math.max(1, Math.ceil(filtered.length / pageSize)),
            summary: {
              totalTickets: tickets.length,
              openCount: 2,
              urgentCount: 1,
              unassignedCount: 1,
            },
          },
        };
      });

      const user = userEvent.setup();
      renderSupportBillingRoutes(['/admin/support']);

      expect(await screen.findByText(/SUP-2026-0901/i)).toBeInTheDocument();
      expect(screen.getByText(/Page/i).closest('p')).toHaveTextContent('Page 1 of 2');

      await user.click(screen.getByRole('button', { name: 'Next page' }));
      await waitFor(() => {
        expect(screen.getByText(/Page/i).closest('p')).toHaveTextContent('Page 2 of 2');
      });
      expect(screen.getByText(/SUP-2026-0906/i)).toBeInTheDocument();

      await user.selectOptions(screen.getByLabelText('Filter by status'), 'WAITING_ON_CLIENT');
      expect(await screen.findByText(/SUP-2026-0903/i)).toBeInTheDocument();
      expect(screen.queryByText(/SUP-2026-0901/i)).not.toBeInTheDocument();

      await user.type(screen.getByLabelText(/Search support tickets/i), 'nonexistent-ticket-999');
      expect(await screen.findByText(/No support tickets found/i)).toBeInTheDocument();

      await user.click(screen.getByRole('button', { name: /Clear filters/i }));
      expect(await screen.findByText(/SUP-2026-0901/i)).toBeInTheDocument();
    });

    it('visually and data-model separates client-visible replies from internal staff notes and supports updates', async () => {
      const ticketState = structuredClone(createSampleTickets()[0]);

      vi.spyOn(http, 'get').mockImplementation(async () => ({
        data: {
          item: structuredClone(ticketState),
          staffDirectory: TEST_STAFF_DIRECTORY,
        },
      }));
      vi.spyOn(http, 'post').mockImplementation(async (url, body) => {
        if (url.endsWith('/messages')) {
          if (body.messageType === 'CLIENT_REPLY') {
            expect(body.visibility).toBe('CLIENT_VISIBLE');
            ticketState.clientMessages.push({
              id: `cm-${Date.now()}`,
              authorName: 'Support Admin',
              authorRole: 'STAFF',
              message: body.message,
              createdAt: '2026-12-06T10:00:00Z',
              messageType: 'CLIENT_REPLY',
              visibility: 'CLIENT_VISIBLE',
            });
          } else {
            expect(body.visibility).toBe('INTERNAL_ONLY');
            ticketState.internalNotes.push({
              id: `in-${Date.now()}`,
              authorName: 'Support Admin',
              authorRole: 'STAFF',
              note: body.message,
              createdAt: '2026-12-06T10:05:00Z',
              messageType: 'INTERNAL_NOTE',
              visibility: 'INTERNAL_ONLY',
            });
          }
          return {
            data: {
              item: structuredClone(ticketState),
              message: 'Message saved.',
            },
          };
        }
        if (url.endsWith('/assign')) {
          const staff = TEST_STAFF_DIRECTORY.find((m) => m.id === body.assigneeId);
          ticketState.assigneeId = staff.id;
          ticketState.assigneeName = staff.name;
          ticketState.assigneeRole = staff.role;
          return {
            data: {
              item: structuredClone(ticketState),
              message: `Assigned to ${staff.name}.`,
            },
          };
        }
        throw new Error(`Unexpected POST ${url}`);
      });
      vi.spyOn(http, 'patch').mockImplementation(async (_url, body) => {
        ticketState.status = body.status;
        ticketState.priority = body.priority;
        return {
          data: {
            item: structuredClone(ticketState),
            message: 'Ticket status and priority updated.',
          },
        };
      });

      const user = userEvent.setup();
      renderSupportBillingRoutes(['/admin/support/sup-901']);

      expect(
        await screen.findByRole('heading', {
          name: /Staging SSO callback URL needs updated production domain/i,
        })
      ).toBeInTheDocument();
      expect(screen.getAllByText(/SUP-2026-0901/i).length).toBeGreaterThanOrEqual(1);

      // Client Conversation tab is active by default: shows client messages, NEVER internal notes
      const clientList = screen.getByRole('list', {
        name: /Client-visible conversation messages/i,
      });
      expect(
        within(clientList).getByText(/We have updated the staging allow-list/i)
      ).toBeInTheDocument();
      expect(
        screen.queryByText(/Internal DevOps check: verified IdP metadata XML fingerprint/i)
      ).not.toBeInTheDocument();
      expect(
        screen.getByText(/Replies posted here are visible to the client in their portal/i)
      ).toBeInTheDocument();

      // Post a client reply -> appears in Client Conversation ONLY
      await user.type(
        screen.getByLabelText(/Client-Visible Reply/i),
        'Please confirm your QA team can sign in now.'
      );
      await user.click(screen.getByRole('button', { name: /Send Client Reply/i }));
      expect(
        await within(clientList).findByText(/Please confirm your QA team can sign in now\./i)
      ).toBeInTheDocument();

      // Switch to Internal Staff Notes tab: shows internal notes, NEVER client messages
      await user.click(screen.getByRole('tab', { name: /Internal Staff Notes/i }));
      const notesList = await screen.findByRole('list', { name: /Internal staff notes/i });
      expect(
        within(notesList).getByText(/Internal DevOps check: verified IdP metadata XML fingerprint/i)
      ).toBeInTheDocument();
      expect(
        within(notesList).queryByText(/Please confirm your QA team can sign in now\./i)
      ).not.toBeInTheDocument();
      expect(
        screen.getByText(/Internal notes are marked INTERNAL_ONLY and are never displayed/i)
      ).toBeInTheDocument();

      // Post an internal staff note -> appears in Internal Staff Notes ONLY
      await user.type(
        screen.getByLabelText(/Internal Staff Note/i, { selector: 'textarea' }),
        'Rotated backup IdP certificate in vault.'
      );
      await user.click(screen.getByRole('button', { name: /Save Internal Note/i }));
      expect(
        await within(notesList).findByText(/Rotated backup IdP certificate in vault\./i)
      ).toBeInTheDocument();

      // Switch back to Client Conversation and verify the internal note did NOT leak into client thread
      await user.click(screen.getByRole('tab', { name: /Client Conversation/i }));
      expect(
        screen.queryByText(/Rotated backup IdP certificate in vault\./i)
      ).not.toBeInTheDocument();

      // Update status & priority
      await user.selectOptions(screen.getByLabelText(/Ticket Status/i), 'WAITING_ON_CLIENT');
      await user.selectOptions(screen.getByLabelText(/Ticket Priority/i), 'URGENT');
      await user.click(screen.getByRole('button', { name: /Update Status & Priority/i }));
      await waitFor(() => {
        expect(screen.getByText(/Priority: Urgent/i)).toBeInTheDocument();
      });

      // Reassign staff member
      await user.selectOptions(screen.getByLabelText(/Assign Staff Member/i), 'staff-3');
      await user.click(screen.getByRole('button', { name: /Assign Staff Member/i }));
      await waitFor(() => {
        expect(screen.getByText(/Assignee: Priya Deshmukh/i)).toBeInTheDocument();
      });
    });
  });

  describe('Admin Support capability gating & mixed API channel separation', () => {
    it('hides staff assignment controls when capabilities.canAssign is false and separates mixed API messages', async () => {
      clearSupportBillingEnvs();
      vi.stubEnv('VITE_SUPPORT_TICKETS_ENDPOINT', '/api/v1/admin/support/tickets');

      vi.spyOn(http, 'get').mockResolvedValue({
        data: {
          item: {
            id: 'srv-sup-1',
            ticketNumber: 'SUP-SRV-101',
            subject: 'API-backed capability gated ticket',
            clientName: 'Western Co-op Bank',
            status: 'OPEN',
            priority: 'HIGH',
            assigneeId: 'staff-1',
            assigneeName: 'Ananya Kulkarni',
            assigneeRole: 'ADMIN',
            messages: [
              {
                id: 'm1',
                senderName: 'Bank Ops',
                senderRole: 'CLIENT',
                message: 'Public client message from API.',
                visibility: 'CLIENT_VISIBLE',
                createdAt: '2026-12-05T08:00:00Z',
              },
              {
                id: 'm2',
                senderName: 'Staff Lead',
                senderRole: 'STAFF',
                message: 'Private internal escalation note from API.',
                visibility: 'INTERNAL_ONLY',
                createdAt: '2026-12-05T08:15:00Z',
              },
            ],
            capabilities: {
              canReplyClient: true,
              canAddInternalNote: true,
              canAssign: false,
              canUpdateStatus: false,
              canUpdatePriority: false,
            },
          },
        },
      });

      const user = userEvent.setup();
      renderSupportBillingRoutes(['/admin/support/srv-sup-1']);

      expect(
        await screen.findByRole('heading', { name: /API-backed capability gated ticket/i })
      ).toBeInTheDocument();
      expect(screen.getAllByText(/SUP-SRV-101/i).length).toBeGreaterThanOrEqual(1);
      expect(screen.getByText(/Public client message from API\./i)).toBeInTheDocument();
      expect(
        screen.queryByText(/Private internal escalation note from API\./i)
      ).not.toBeInTheDocument();

      // Assignment controls MUST NOT render when capabilities.canAssign is false
      expect(screen.queryByLabelText(/Assign Staff Member/i)).not.toBeInTheDocument();
      expect(
        screen.queryByRole('button', { name: /Assign Staff Member/i })
      ).not.toBeInTheDocument();
      expect(screen.getByText(/Assignment Restricted/i)).toBeInTheDocument();

      // Status & priority controls are disabled when capabilities are false
      expect(screen.getByLabelText(/Ticket Status/i)).toBeDisabled();
      expect(screen.getByLabelText(/Ticket Priority/i)).toBeDisabled();

      // Switch to Internal Staff Notes tab -> shows internal note only
      await user.click(screen.getByRole('tab', { name: /Internal Staff Notes/i }));
      expect(
        await screen.findByText(/Private internal escalation note from API\./i)
      ).toBeInTheDocument();
      expect(screen.queryByText(/Public client message from API\./i)).not.toBeInTheDocument();
    });
  });

  describe('Admin Billing Overview & Invoice Detail', () => {
    beforeEach(() => {
      clearSupportBillingEnvs();
      vi.stubEnv('VITE_BILLING_INVOICES_ENDPOINT', '/api/v1/admin/billing/invoices');
      vi.stubEnv('VITE_BILLING_PAYMENTS_ENDPOINT', '/api/v1/admin/billing/payments');
    });

    it('renders invoices, server-returned amounts, pagination, payment records, receipt metadata, capability-gated print/download, and zero card inputs', async () => {
      const invoices = createSampleInvoices();
      const payments = [
        {
          id: 'pay-701',
          receiptNumber: 'RCPT-2026-701',
          referenceNumber: 'UTR-HDFC-881240',
          invoiceId: 'inv-801',
          invoiceNumber: 'INV-2026-0801',
          clientName: 'Sahyadri Precision Systems',
          paidAt: '2026-10-25T11:15:00Z',
          amount: 590000,
          currency: 'INR',
          paymentMethodLabel: 'NEFT Bank Transfer',
          status: 'SETTLED',
          receiptIssuedBy: 'Friendship Finance Desk',
          receiptFileName: 'RCPT-2026-701.pdf',
          capabilities: { canDownloadReceipt: true, canPrintReceipt: true },
        },
        {
          id: 'pay-705',
          receiptNumber: 'RCPT-2026-705',
          referenceNumber: 'ACH-PENDING-4091',
          invoiceId: 'inv-803',
          invoiceNumber: 'INV-2026-0803',
          clientName: 'Deccan Freight & Warehousing',
          paidAt: '2026-12-05T07:30:00Z',
          amount: 150000,
          currency: 'INR',
          paymentMethodLabel: 'Corporate Cheque Clearing',
          status: 'PENDING',
          receiptIssuedBy: 'Pending Bank Clearing',
          capabilities: { canDownloadReceipt: false, canPrintReceipt: false },
        },
      ];

      vi.spyOn(http, 'get').mockImplementation(async (url) => {
        if (url.includes('/inv-801/print')) {
          return { data: { fileName: 'INV-2026-0801.pdf' } };
        }
        const parsedUrl = new URL(url, 'http://localhost');
        if (parsedUrl.pathname === '/api/v1/admin/billing/invoices') {
          const page = Math.max(1, Number(parsedUrl.searchParams.get('page')) || 1);
          const pageSize = Math.max(1, Number(parsedUrl.searchParams.get('pageSize')) || 5);
          const start = (page - 1) * pageSize;
          return {
            data: {
              items: invoices.slice(start, start + pageSize),
              page,
              pageSize,
              total: invoices.length,
              totalPages: 2,
              summary: {
                currency: 'INR',
                totalInvoiced: 2206380,
                totalPaid: 1197000,
                outstandingBalance: 1009380,
                overdueCount: 1,
              },
            },
          };
        }
        if (parsedUrl.pathname === '/api/v1/admin/billing/payments') {
          return {
            data: {
              items: payments,
              page: 1,
              pageSize: 5,
              total: payments.length,
              totalPages: 1,
            },
          };
        }
        throw new Error(`Unexpected GET ${url}`);
      });

      const user = userEvent.setup();
      const printSpy = vi.spyOn(window, 'print').mockImplementation(() => {});

      renderSupportBillingRoutes(['/admin/billing']);

      expect(await screen.findByText(/Total Invoiced \(Server\)/i)).toBeInTheDocument();
      expect(screen.getByText(/₹22,06,380/i)).toBeInTheDocument();
      expect(screen.getByText(/INV-2026-0801/i)).toBeInTheDocument();
      expect(screen.getByText(/Page/i).closest('p')).toHaveTextContent('Page 1 of 2');

      // Capability gating on invoice rows
      expect(screen.getByRole('button', { name: /Download invoice INV-2026-0801/i })).toBeEnabled();
      expect(screen.getByRole('button', { name: /Print invoice INV-2026-0801/i })).toBeEnabled();
      expect(
        screen.getByRole('button', { name: /Download invoice INV-2026-0803/i })
      ).toBeDisabled();
      expect(screen.getByRole('button', { name: /Print invoice INV-2026-0803/i })).toBeDisabled();

      // Print enabled invoice
      await user.click(screen.getByRole('button', { name: /Print invoice INV-2026-0801/i }));
      expect(printSpy).toHaveBeenCalledTimes(1);

      // Pagination to page 2
      await user.click(screen.getByRole('button', { name: 'Next page' }));
      await waitFor(() => {
        expect(screen.getByText(/Page/i).closest('p')).toHaveTextContent('Page 2 of 2');
      });
      expect(screen.getByText(/INV-2026-0806/i)).toBeInTheDocument();

      // Payment Records tab
      await user.click(screen.getByRole('tab', { name: /Payment Records/i }));
      expect(await screen.findByText(/RCPT-2026-701/i)).toBeInTheDocument();
      expect(screen.getAllByText(/NEFT Bank Transfer/i).length).toBeGreaterThanOrEqual(1);
      expect(screen.getByRole('button', { name: /Download receipt RCPT-2026-701/i })).toBeEnabled();
      expect(screen.getByRole('button', { name: /Print receipt RCPT-2026-701/i })).toBeEnabled();
      expect(
        screen.getByRole('button', { name: /Download receipt RCPT-2026-705/i })
      ).toBeDisabled();

      // Zero card collection fields anywhere
      expect(
        screen.queryByLabelText(/card number|cvv|cvc|expiry|expiration|cardholder/i)
      ).not.toBeInTheDocument();
    });

    it('renders invoice detail with line items, server-returned financials, payment receipts, capability gating, and zero card fields', async () => {
      const invoice802 = createSampleInvoices()[1];
      vi.spyOn(http, 'get').mockResolvedValue({
        data: { item: invoice802 },
      });

      renderSupportBillingRoutes(['/admin/billing/invoices/inv-802']);

      expect(
        await screen.findByRole('heading', {
          name: /Milestone 2 — Core Portal Delivery & Staging Release/i,
        })
      ).toBeInTheDocument();
      expect(screen.getAllByText(/INV-2026-0802/i).length).toBeGreaterThanOrEqual(1);
      expect(screen.getByText(/Server-Returned Financial Breakdown/i)).toBeInTheDocument();
      expect(screen.getByText(/₹7,50,000/i)).toBeInTheDocument();
      expect(screen.getAllByText(/₹20,339/i).length).toBeGreaterThanOrEqual(2);
      expect(screen.getAllByText(/₹1,30,339/i).length).toBeGreaterThanOrEqual(2);
      expect(screen.getAllByText(/₹8,60,000/i).length).toBeGreaterThanOrEqual(2);
      expect(screen.getAllByText(/₹4,30,000/i).length).toBeGreaterThanOrEqual(2);

      // Line items
      expect(screen.getByText(/Core Portal Engineering Sprints \(1-2\)/i)).toBeInTheDocument();

      // Receipt metadata
      expect(screen.getByText('RCPT-2026-702')).toBeInTheDocument();
      expect(screen.getByText(/File: RCPT-2026-702\.pdf/i)).toBeInTheDocument();
      expect(screen.getByText(/RTGS Corporate Transfer/i)).toBeInTheDocument();
      expect(screen.getByText(/UTR-ICICI-550192/i)).toBeInTheDocument();

      // Capability gating on invoice & receipt
      expect(screen.getByRole('button', { name: /Print invoice INV-2026-0802/i })).toBeEnabled();
      expect(
        screen.getByRole('button', { name: /Download invoice INV-2026-0802/i })
      ).toBeDisabled();
      expect(screen.getByRole('button', { name: /Download receipt RCPT-2026-702/i })).toBeEnabled();
      expect(screen.getByRole('button', { name: /Print receipt RCPT-2026-702/i })).toBeDisabled();

      // Zero card inputs
      expect(
        screen.queryByLabelText(/card number|cvv|cvc|expiry|expiration|cardholder/i)
      ).not.toBeInTheDocument();
    });
  });
});
