import { QueryClientProvider } from '@tanstack/react-query';
import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { ToastProvider } from '@/components/feedback/ToastProvider';
import { ClientApprovalsPage } from '@/features/clientPortal/pages/ClientApprovalsPage';
import { ClientBillingPage } from '@/features/clientPortal/pages/ClientBillingPage';
import { ClientSupportDetailPage } from '@/features/clientPortal/pages/ClientSupportDetailPage';
import { ClientSupportPage } from '@/features/clientPortal/pages/ClientSupportPage';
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

function renderClientCommercialRoutes(initialEntries = ['/client/billing']) {
  const queryClient = createTestQueryClient();
  const utils = render(
    <QueryClientProvider client={queryClient}>
      <ToastProvider>
        <MemoryRouter initialEntries={initialEntries}>
          <Routes>
            <Route path="/client/billing" element={<ClientBillingPage />} />
            <Route path="/client/approvals" element={<ClientApprovalsPage />} />
            <Route path="/client/support" element={<ClientSupportPage />} />
            <Route path="/client/support/:id" element={<ClientSupportDetailPage />} />
          </Routes>
        </MemoryRouter>
      </ToastProvider>
    </QueryClientProvider>
  );
  return { ...utils, queryClient };
}

function clearClientCommercialEnvs() {
  vi.stubEnv('VITE_CLIENT_QUOTATIONS_ENDPOINT', '');
  vi.stubEnv('VITE_CLIENT_CONTRACTS_ENDPOINT', '');
  vi.stubEnv('VITE_CLIENT_INVOICES_ENDPOINT', '');
  vi.stubEnv('VITE_CLIENT_APPROVALS_ENDPOINT', '');
  vi.stubEnv('VITE_CLIENT_SUPPORT_ENDPOINT', '');
}

describe('Phase 8 Client Portal — Commercial, Approvals & Support', () => {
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
      clearClientCommercialEnvs();
    });

    it('renders API_CONTRACT_PENDING with retry across Billing tabs, Approvals, Support list, and Support detail', async () => {
      const user = userEvent.setup();

      const billing = renderClientCommercialRoutes(['/client/billing']);
      expect(
        await screen.findByText(/Client Quotations API Contract Pending/i)
      ).toBeInTheDocument();
      expect(screen.getByRole('button', { name: /Try again/i })).toBeInTheDocument();

      await user.click(screen.getByRole('tab', { name: /Contracts/i }));
      expect(await screen.findByText(/Client Contracts API Contract Pending/i)).toBeInTheDocument();
      expect(screen.getByRole('button', { name: /Try again/i })).toBeInTheDocument();

      await user.click(screen.getByRole('tab', { name: /Invoices & Payment Status/i }));
      expect(await screen.findByText(/Client Invoices API Contract Pending/i)).toBeInTheDocument();
      expect(screen.getByRole('button', { name: /Try again/i })).toBeInTheDocument();
      billing.unmount();

      const approvals = renderClientCommercialRoutes(['/client/approvals']);
      expect(await screen.findByText(/Client Approvals API Contract Pending/i)).toBeInTheDocument();
      expect(screen.getByRole('button', { name: /Try again/i })).toBeInTheDocument();
      approvals.unmount();

      const support = renderClientCommercialRoutes(['/client/support']);
      expect(await screen.findByText(/Client Support API Contract Pending/i)).toBeInTheDocument();
      expect(screen.getByRole('button', { name: /Try again/i })).toBeInTheDocument();
      expect(screen.getByRole('button', { name: /New Support Ticket/i })).toBeDisabled();
      support.unmount();

      const supportDetail = renderClientCommercialRoutes(['/client/support/csup-501']);
      expect(
        await screen.findByText(/Client Support Ticket API Contract Pending/i)
      ).toBeInTheDocument();
      expect(screen.getByRole('button', { name: /Try again/i })).toBeInTheDocument();
      supportDetail.unmount();
    });
  });

  describe('HTTP API Billing: Quotations, Contracts, Invoices & capability gating', () => {
    beforeEach(() => {
      clearClientCommercialEnvs();
      vi.stubEnv('VITE_CLIENT_QUOTATIONS_ENDPOINT', '/api/v1/client/quotations');
      vi.stubEnv('VITE_CLIENT_CONTRACTS_ENDPOINT', '/api/v1/client/contracts');
      vi.stubEnv('VITE_CLIENT_INVOICES_ENDPOINT', '/api/v1/client/invoices');

      vi.spyOn(http, 'get').mockImplementation(async (url) => {
        if (url === '/api/v1/client/quotations') {
          return {
            data: {
              items: [
                {
                  id: 'cqt-101',
                  quotationNumber: 'QT-2026-0501',
                  version: 2,
                  title: 'Enterprise Client Portal Modernization Proposal',
                  projectName: 'Client Portal Phase 2',
                  status: 'SENT',
                  currency: 'INR',
                  subtotal: 1640000,
                  discountTotal: 140000,
                  taxTotal: 270000,
                  grandTotal: 1770000,
                  paymentStatus: 'NOT_INVOICED',
                  capabilities: { canPreview: true, canDownload: true, canPrint: true },
                },
                {
                  id: 'cqt-102',
                  quotationNumber: 'QT-2026-0488',
                  version: 1,
                  title: 'Managed Cloud Reliability & Security Retainer',
                  projectName: 'Cloud Operations Retainer',
                  status: 'ACCEPTED',
                  currency: 'INR',
                  subtotal: 720000,
                  discountTotal: 36000,
                  taxTotal: 123120,
                  grandTotal: 807120,
                  paymentStatus: 'PARTIALLY_PAID',
                  capabilities: { canPreview: true, canDownload: false, canPrint: true },
                },
              ],
              total: 2,
            },
          };
        }

        if (url === '/api/v1/client/contracts') {
          return {
            data: {
              items: [
                {
                  id: 'ccon-201',
                  contractNumber: 'MSA-2026-014',
                  title: 'Master Services Agreement & Delivery SOW',
                  contractType: 'Master Services Agreement',
                  projectName: 'Client Portal Phase 2',
                  status: 'ACTIVE',
                  paymentStatus: 'PARTIALLY_PAID',
                  currency: 'INR',
                  contractValue: 2577120,
                  billedAmount: 1450000,
                  remainingAmount: 1127120,
                  capabilities: { canPreview: true, canDownload: true, canPrint: true },
                },
                {
                  id: 'ccon-202',
                  contractNumber: 'NDA-2026-003',
                  title: 'Mutual Non-Disclosure Agreement',
                  contractType: 'Confidentiality Agreement',
                  projectName: 'All Active Engagements',
                  status: 'ACTIVE',
                  paymentStatus: 'NO_BALANCE',
                  currency: 'INR',
                  contractValue: 0,
                  billedAmount: 0,
                  remainingAmount: 0,
                  capabilities: { canPreview: true, canDownload: false, canPrint: false },
                },
              ],
              total: 2,
            },
          };
        }

        if (url === '/api/v1/client/invoices') {
          return {
            data: {
              items: [
                {
                  id: 'cinv-301',
                  invoiceNumber: 'INV-2026-0301',
                  title: 'Milestone 1 — Discovery & Architecture Sign-Off',
                  projectName: 'Client Portal Phase 2',
                  contractNumber: 'MSA-2026-014',
                  currency: 'INR',
                  subtotal: 500000,
                  discountTotal: 0,
                  taxTotal: 90000,
                  grandTotal: 590000,
                  paidAmount: 590000,
                  balanceDue: 0,
                  paymentStatus: 'PAID',
                  paymentRecords: [
                    {
                      id: 'pay-1',
                      receiptNumber: 'RCPT-2026-881',
                      paidAt: '2026-10-25T11:15:00Z',
                      amount: 590000,
                      currency: 'INR',
                      methodLabel: 'NEFT Bank Transfer',
                      status: 'SETTLED',
                    },
                  ],
                  capabilities: { canPreview: true, canDownload: true, canPrint: true },
                },
                {
                  id: 'cinv-302',
                  invoiceNumber: 'INV-2026-0318',
                  title: 'Milestone 2 — Core Portal Delivery & Staging Release',
                  projectName: 'Client Portal Phase 2',
                  contractNumber: 'MSA-2026-014',
                  currency: 'INR',
                  subtotal: 750000,
                  discountTotal: 20339,
                  taxTotal: 130339,
                  grandTotal: 860000,
                  paidAmount: 430000,
                  balanceDue: 430000,
                  paymentStatus: 'PARTIALLY_PAID',
                  capabilities: { canPreview: true, canDownload: false, canPrint: true },
                },
              ],
              summary: {
                currency: 'INR',
                totalInvoiced: 1450000,
                totalPaid: 1020000,
                outstandingBalance: 430000,
                totalsSource: 'Backend authoritative',
              },
              total: 2,
            },
          };
        }

        return { data: { items: [], total: 0 } };
      });
    });

    it('renders server-returned quotation totals, capability-gated actions, contracts, and invoices without collecting card data', async () => {
      const user = userEvent.setup();
      renderClientCommercialRoutes(['/client/billing']);

      expect(await screen.findByText(/QT-2026-0501/i)).toBeInTheDocument();
      expect(screen.getByText(/₹17,70,000/i)).toBeInTheDocument();

      // Capability gating on quotation row buttons
      expect(
        screen.getByRole('button', { name: /Download quotation QT-2026-0501/i })
      ).toBeEnabled();
      expect(
        screen.getByRole('button', { name: /Download quotation QT-2026-0488/i })
      ).toBeDisabled();

      // Open quotation preview dialog
      await user.click(screen.getByRole('button', { name: /Inspect quotation QT-2026-0501/i }));
      const qtDialog = await screen.findByRole('dialog');
      expect(within(qtDialog).getByText(/Subtotal/i)).toBeInTheDocument();
      expect(within(qtDialog).getByText(/₹16,40,000/i)).toBeInTheDocument();
      expect(within(qtDialog).getByText(/₹1,40,000/i)).toBeInTheDocument();
      expect(within(qtDialog).getByText(/₹2,70,000/i)).toBeInTheDocument();
      await user.click(within(qtDialog).getByRole('button', { name: /Close dialog/i }));

      // Switch to Contracts tab
      await user.click(screen.getByRole('tab', { name: /Contracts/i }));
      expect(await screen.findByText(/MSA-2026-014/i)).toBeInTheDocument();
      expect(screen.getByRole('button', { name: /Download contract MSA-2026-014/i })).toBeEnabled();
      expect(
        screen.getByRole('button', { name: /Download contract NDA-2026-003/i })
      ).toBeDisabled();

      // Switch to Invoices & Payment Status tab
      await user.click(screen.getByRole('tab', { name: /Invoices & Payment Status/i }));
      expect(await screen.findByText(/INV-2026-0301/i)).toBeInTheDocument();
      expect(screen.getByText(/INV-2026-0318/i)).toBeInTheDocument();
      expect(screen.getByText(/Total Invoiced \(Server\)/i)).toBeInTheDocument();
      expect(screen.getByText(/Outstanding Balance \(Server\)/i)).toBeInTheDocument();
      expect(screen.getByRole('button', { name: /Download invoice INV-2026-0301/i })).toBeEnabled();
      expect(
        screen.getByRole('button', { name: /Download invoice INV-2026-0318/i })
      ).toBeDisabled();

      // Verify payment card data is never requested or rendered
      expect(screen.queryByLabelText(/card number|cvv|expiry/i)).not.toBeInTheDocument();

      // Inspect invoice details & read-only receipt metadata
      await user.click(screen.getByRole('button', { name: /Inspect invoice INV-2026-0301/i }));
      const invDialog = await screen.findByRole('dialog');
      expect(within(invDialog).getByText(/RCPT-2026-881/i)).toBeInTheDocument();
      expect(within(invDialog).getByText(/NEFT Bank Transfer/i)).toBeInTheDocument();
    });
  });

  describe('Approvals & Feedback server-confirmed outcomes', () => {
    it('awaits server confirmation before reflecting approval decision in API mode', async () => {
      clearClientCommercialEnvs();
      vi.stubEnv('VITE_CLIENT_APPROVALS_ENDPOINT', '/api/v1/client/approvals');

      let approvalStatus = 'PENDING';
      let decidedAt = null;
      let clientComment = '';
      let resolvePost;
      const postPromise = new Promise((resolve) => {
        resolvePost = resolve;
      });

      vi.spyOn(http, 'get').mockImplementation(async () => ({
        data: {
          items: [
            {
              id: 'apr-api-1',
              referenceCode: 'APR-API-001',
              title: 'Phase 2 Staging Deliverable Sign-Off',
              category: 'DELIVERABLE',
              projectName: 'Client Portal Phase 2',
              milestoneTitle: 'UAT Release',
              summary: 'Review staging release for sign-off.',
              status: approvalStatus,
              dueDate: '2026-12-20',
              decidedAt,
              clientComment,
              serverConfirmed: approvalStatus !== 'PENDING',
              internalNotes: 'INTERNAL-APPROVAL-NOTE-LEAK-CHECK',
              capabilities: {
                canApprove: approvalStatus === 'PENDING',
                canRequestChanges: approvalStatus === 'PENDING',
              },
            },
          ],
          total: 1,
        },
      }));

      vi.spyOn(http, 'post').mockImplementation(async (_url, body) => {
        await postPromise;
        approvalStatus = body?.decision || 'APPROVED';
        decidedAt = '2026-12-05T12:00:00Z';
        clientComment = body?.comment || '';
        return {
          data: {
            item: {
              id: 'apr-api-1',
              referenceCode: 'APR-API-001',
              title: 'Phase 2 Staging Deliverable Sign-Off',
              category: 'DELIVERABLE',
              status: approvalStatus,
              decidedAt,
              clientComment,
              serverConfirmed: true,
              capabilities: { canApprove: false, canRequestChanges: false },
            },
            message: 'Approval confirmed by backend.',
          },
        };
      });

      const user = userEvent.setup();
      renderClientCommercialRoutes(['/client/approvals']);

      expect(await screen.findByText(/APR-API-001/i)).toBeInTheDocument();
      expect(screen.queryByText(/INTERNAL-APPROVAL-NOTE-LEAK-CHECK/i)).not.toBeInTheDocument();

      await user.click(screen.getByRole('button', { name: /^Approve$/i }));
      const dialog = await screen.findByRole('dialog');
      await user.type(
        within(dialog).getByLabelText(/Feedback Comment/i),
        'Looks great on staging.'
      );
      await user.click(within(dialog).getByRole('button', { name: /Confirm Decision/i }));

      // Must show pending server confirmation and NOT optimistically mark Approved before resolution
      expect(await screen.findByText(/Awaiting Server Confirmation/i)).toBeInTheDocument();
      expect(screen.queryByText(/Server-Confirmed Outcome/i)).not.toBeInTheDocument();

      resolvePost();

      await waitFor(() => {
        expect(screen.getByText(/Server-Confirmed Outcome \(Approved\)/i)).toBeInTheDocument();
      });
    });

    it('requires explanation comment when requesting changes before submitting API decision', async () => {
      clearClientCommercialEnvs();
      vi.stubEnv('VITE_CLIENT_APPROVALS_ENDPOINT', '/api/v1/client/approvals');

      const approvalRecord = {
        id: 'capr-401',
        referenceCode: 'APR-2026-041',
        title: 'UAT Staging Sign-Off — Client Document Vault',
        category: 'DELIVERABLE',
        projectName: 'Client Portal Phase 2',
        milestoneTitle: 'Milestone 3: Shared Deliverables & Audit',
        summary: 'Please review the staging release.',
        status: 'PENDING',
        dueDate: '2026-12-10',
        decidedAt: null,
        clientComment: '',
        serverConfirmed: false,
        capabilities: { canApprove: true, canRequestChanges: true },
      };

      vi.spyOn(http, 'get').mockResolvedValue({
        data: { items: [approvalRecord], total: 1 },
      });

      vi.spyOn(http, 'post').mockImplementation(async (_url, body) => {
        approvalRecord.status = body?.decision || 'CHANGES_REQUESTED';
        approvalRecord.clientComment = body?.comment || '';
        approvalRecord.decidedAt = '2026-12-05T12:00:00Z';
        approvalRecord.serverConfirmed = true;
        approvalRecord.capabilities = { canApprove: false, canRequestChanges: false };
        return { data: { item: approvalRecord, message: 'Change request confirmed.' } };
      });

      const user = userEvent.setup();
      renderClientCommercialRoutes(['/client/approvals']);

      expect(await screen.findByText(/APR-2026-041/i)).toBeInTheDocument();
      const changeButtons = screen.getAllByRole('button', { name: /Request Changes/i });
      await user.click(changeButtons[0]);

      const dialog = await screen.findByRole('dialog');
      await user.click(within(dialog).getByRole('button', { name: /Confirm Decision/i }));

      expect(
        await within(dialog).findByText(
          /Provide at least 5 characters explaining the requested changes/i
        )
      ).toBeInTheDocument();

      await user.type(
        within(dialog).getByLabelText(/Feedback Comment/i),
        'Please include export timestamps on the audit summary.'
      );
      await user.click(within(dialog).getByRole('button', { name: /Confirm Decision/i }));

      await waitFor(() => {
        expect(
          screen.getByText(/Please include export timestamps on the audit summary\./i)
        ).toBeInTheDocument();
      });
    });
  });

  describe('Support Tickets create, list, detail, reply & privacy boundary', () => {
    it('supports creating a ticket, navigating to detail, replying, and never renders internal notes', async () => {
      clearClientCommercialEnvs();
      vi.stubEnv('VITE_CLIENT_SUPPORT_ENDPOINT', '/api/v1/client/support');

      const tickets = [
        {
          id: 'csup-501',
          ticketNumber: 'SUP-2026-501',
          subject: 'Staging SSO redirect URL needs updated callback domain',
          category: 'Access & Authentication',
          projectId: 'prj-201',
          projectName: 'Client Portal Phase 2',
          status: 'WAITING_ON_CLIENT',
          priority: 'HIGH',
          description: 'Need confirmation that the new metadata XML is active.',
          createdAt: '2026-12-01T08:45:00Z',
          updatedAt: '2026-12-03T11:20:00Z',
          internalNotes: 'INTERNAL-TICKET-NOTE-DO-NOT-RENDER',
          staffNotes: 'STAFF-ESCALATION-NOTE-DO-NOT-RENDER',
          internalComments: [{ id: 'ic-1', body: 'INTERNAL-COMMENT-DO-NOT-RENDER' }],
          messages: [
            {
              id: 'sm-internal-1',
              senderName: 'DevOps Staff',
              senderRole: 'STAFF',
              message: 'INTERNAL_ONLY_MESSAGE_SHOULD_BE_STRIPPED',
              createdAt: '2026-12-01T10:00:00Z',
              visibility: 'INTERNAL_ONLY',
            },
            {
              id: 'sm-2',
              senderName: 'Friendship Support Desk',
              senderRole: 'SUPPORT',
              message:
                'We updated the staging allow-list. Could you please test login from your staging workspace and confirm?',
              createdAt: '2026-12-03T11:20:00Z',
              visibility: 'CLIENT_VISIBLE',
            },
          ],
          capabilities: { canReply: true },
        },
      ];

      vi.spyOn(http, 'get').mockImplementation(async (url) => {
        if (url === '/api/v1/client/support') {
          return { data: { items: tickets, total: tickets.length, capabilities: { canCreate: true } } };
        }
        const ticketId = url.split('/').pop();
        const found = tickets.find((t) => t.id === ticketId);
        return { data: { item: found } };
      });

      vi.spyOn(http, 'post').mockImplementation(async (url, body) => {
        if (url === '/api/v1/client/support') {
          const newTicket = {
            id: 'csup-503',
            ticketNumber: 'SUP-2026-503',
            subject: body.subject,
            category: body.category || 'General Support',
            priority: body.priority,
            status: 'OPEN',
            description: body.description,
            createdAt: '2026-12-05T10:00:00Z',
            updatedAt: '2026-12-05T10:00:00Z',
            messages: [],
            capabilities: { canReply: true },
          };
          tickets.unshift(newTicket);
          return { data: { item: newTicket } };
        }
        if (url.endsWith('/replies')) {
          const ticketId = url.split('/')[5];
          const found = tickets.find((t) => t.id === ticketId);
          const reply = {
            id: 'sm-new',
            senderName: 'Client Representative',
            senderRole: 'CLIENT',
            message: body.message,
            createdAt: '2026-12-05T11:00:00Z',
            visibility: 'CLIENT_VISIBLE',
          };
          if (found) {
            found.messages.push(reply);
          }
          return { data: { item: found, reply } };
        }
        return { data: {} };
      });

      const user = userEvent.setup();
      renderClientCommercialRoutes(['/client/support']);

      expect(
        await screen.findByText(/Staging SSO redirect URL needs updated callback domain/i)
      ).toBeInTheDocument();

      // Internal fields returned by API must never render
      expect(screen.queryByText(/INTERNAL-TICKET-NOTE-DO-NOT-RENDER/i)).not.toBeInTheDocument();
      expect(screen.queryByText(/STAFF-ESCALATION-NOTE-DO-NOT-RENDER/i)).not.toBeInTheDocument();
      expect(screen.queryByText(/INTERNAL-COMMENT-DO-NOT-RENDER/i)).not.toBeInTheDocument();

      // Create new support ticket
      await user.click(screen.getByRole('button', { name: /New Support Ticket/i }));
      const dialog = await screen.findByRole('dialog');
      await user.type(within(dialog).getByLabelText(/Subject/i), 'Need UAT user invite link');
      await user.selectOptions(within(dialog).getByLabelText(/Priority/i), 'HIGH');
      await user.type(
        within(dialog).getByLabelText(/Description/i),
        'Please send a fresh onboarding invite for our QA reviewer.'
      );
      await user.click(within(dialog).getByRole('button', { name: /Submit Ticket/i }));

      expect(await screen.findByText(/Need UAT user invite link/i)).toBeInTheDocument();

      // Navigate to detail thread of existing ticket
      await user.click(
        screen.getByRole('link', {
          name: /Staging SSO redirect URL needs updated callback domain/i,
        })
      );

      expect(await screen.findByText(/We updated the staging allow-list/i)).toBeInTheDocument();
      expect(
        screen.queryByText(/INTERNAL_ONLY_MESSAGE_SHOULD_BE_STRIPPED/i)
      ).not.toBeInTheDocument();
      expect(screen.queryByText(/INTERNAL-TICKET-NOTE-DO-NOT-RENDER/i)).not.toBeInTheDocument();

      // Post a client reply
      await user.type(
        screen.getByLabelText(/Reply Message/i),
        'Tested staging SSO and confirmed callback works.'
      );
      await user.click(screen.getByRole('button', { name: /Send Reply/i }));

      expect(
        await screen.findByText(/Tested staging SSO and confirmed callback works\./i)
      ).toBeInTheDocument();
    });

    it('strips internalNotes, staffNotes, internalComments, and visibility=INTERNAL_ONLY from API responses', async () => {
      clearClientCommercialEnvs();
      vi.stubEnv('VITE_CLIENT_QUOTATIONS_ENDPOINT', '/api/v1/client/quotations');
      vi.stubEnv('VITE_CLIENT_SUPPORT_ENDPOINT', '/api/v1/client/support');

      vi.spyOn(http, 'get').mockImplementation(async (url) => {
        if (url === '/api/v1/client/quotations') {
          return {
            data: {
              items: [
                {
                  id: 'qt-sec-1',
                  quotationNumber: 'QT-SEC-001',
                  version: 1,
                  title: 'Client Cloud Advisory',
                  status: 'SENT',
                  currency: 'INR',
                  subtotal: 100000,
                  discountTotal: 0,
                  taxTotal: 18000,
                  grandTotal: 118000,
                  internalNotes: 'SECRET_MARGIN_35_PERCENT',
                  staffNotes: 'SECRET_STAFF_QUOTATION_NOTE',
                  internalComments: [{ body: 'SECRET_INTERNAL_COMMENT' }],
                  capabilities: { canPreview: true, canDownload: false, canPrint: false },
                },
              ],
              total: 1,
            },
          };
        }

        if (url === '/api/v1/client/support/sup-sec-1') {
          return {
            data: {
              item: {
                id: 'sup-sec-1',
                ticketNumber: 'SUP-SEC-001',
                subject: 'Production health check inquiry',
                status: 'OPEN',
                priority: 'HIGH',
                description: 'Checking weekly health report status.',
                internalNotes: 'SECRET_TICKET_INTERNAL_NOTE',
                staffNotes: 'SECRET_STAFF_ONLY_ESCALATION',
                internalComments: [{ message: 'SECRET_INTERNAL_THREAD_NOTE' }],
                internalDocuments: [{ fileName: 'secret-staff-runbook.pdf' }],
                privateEmployeeInfo: { phone: '9999999999' },
                messages: [
                  {
                    id: 'm-client-1',
                    senderName: 'Client User',
                    senderRole: 'CLIENT',
                    message: 'Visible client message.',
                    createdAt: '2026-12-05T05:00:00Z',
                    visibility: 'CLIENT_VISIBLE',
                  },
                  {
                    id: 'm-staff-hidden',
                    senderName: 'Engineer',
                    senderRole: 'STAFF',
                    message: 'SECRET_INTERNAL_ONLY_MESSAGE_TEXT',
                    createdAt: '2026-12-05T05:10:00Z',
                    visibility: 'INTERNAL_ONLY',
                  },
                ],
                capabilities: { canReply: true },
              },
            },
          };
        }

        return { data: { items: [], total: 0 } };
      });

      const billingView = renderClientCommercialRoutes(['/client/billing']);
      expect(await screen.findByText(/QT-SEC-001/i)).toBeInTheDocument();
      expect(screen.queryByText(/SECRET_MARGIN_35_PERCENT/i)).not.toBeInTheDocument();
      expect(screen.queryByText(/SECRET_STAFF_QUOTATION_NOTE/i)).not.toBeInTheDocument();
      expect(screen.queryByText(/SECRET_INTERNAL_COMMENT/i)).not.toBeInTheDocument();
      billingView.unmount();

      renderClientCommercialRoutes(['/client/support/sup-sec-1']);
      expect(await screen.findByText(/Visible client message\./i)).toBeInTheDocument();
      expect(screen.queryByText(/SECRET_TICKET_INTERNAL_NOTE/i)).not.toBeInTheDocument();
      expect(screen.queryByText(/SECRET_STAFF_ONLY_ESCALATION/i)).not.toBeInTheDocument();
      expect(screen.queryByText(/SECRET_INTERNAL_THREAD_NOTE/i)).not.toBeInTheDocument();
      expect(screen.queryByText(/secret-staff-runbook\.pdf/i)).not.toBeInTheDocument();
      expect(screen.queryByText(/SECRET_INTERNAL_ONLY_MESSAGE_TEXT/i)).not.toBeInTheDocument();
      expect(screen.queryByText(/9999999999/i)).not.toBeInTheDocument();
    });

    it('shows project advance paid and remaining balance due on Client Billing and submits remaining payment for the project', async () => {
      clearClientCommercialEnvs();
      vi.stubEnv('VITE_CLIENT_QUOTATIONS_ENDPOINT', '/api/v1/client/quotations');
      vi.stubEnv('VITE_CLIENT_CONTRACTS_ENDPOINT', '/api/v1/client/contracts');
      vi.stubEnv('VITE_CLIENT_INVOICES_ENDPOINT', '/api/v1/client/invoices');
      const user = userEvent.setup();
      vi.spyOn(http, 'get').mockImplementation(async (url) => {
        if (url.includes('/client/quotations') || url.includes('/client/contracts')) {
          return { data: { items: [], page: 1, pageSize: 5, totalItems: 0, totalPages: 1 } };
        }
        if (url.includes('/client/invoices')) {
          return {
            data: {
              items: [],
              page: 1,
              pageSize: 5,
              totalItems: 0,
              totalPages: 1,
              payments: [
                {
                  id: 1,
                  receiptNumber: 'RCPT-ADV-101',
                  paidAt: '2026-12-19T10:00:00Z',
                  amount: 25000,
                  currency: 'INR',
                  methodLabel: 'UPI',
                  status: 'SETTLED',
                  referenceNumber: 'UTR-ADV-101',
                  projectId: 10,
                  projectName: 'Portal Demo Website',
                },
              ],
              projectBalances: [
                {
                  projectId: 10,
                  projectCode: 'PRJ-010',
                  projectName: 'Portal Demo Website',
                  organizationName: 'Client Org',
                  status: 'ACTIVE',
                  currency: 'INR',
                  budgetAmount: 50000,
                  advancePaidAmount: 25000,
                  invoicePaidAmount: 0,
                  paidAmount: 25000,
                  remainingAmount: 25000,
                  pendingVerificationAmount: 0,
                  actionUrl: '/client/billing?tab=invoices&projectId=10',
                },
              ],
              summary: {
                currency: 'INR',
                totalInvoiced: 0,
                totalPaid: 0,
                outstandingBalance: 0,
              },
            },
          };
        }
        return { data: { items: [] } };
      });

      const postSpy = vi.spyOn(http, 'post').mockResolvedValue({
        data: {
          item: {
            id: 2,
            receiptNumber: 'SUB-102',
            paidAt: '2026-12-20T12:00:00Z',
            amount: 25000,
            currency: 'INR',
            methodLabel: 'UPI',
            status: 'PENDING_VERIFICATION',
            referenceNumber: 'UTR-REM-202',
            projectId: 10,
            projectName: 'Portal Demo Website',
          },
          message: 'Payment reference submitted for finance verification.',
        },
      });

      renderClientCommercialRoutes(['/client/billing?tab=invoices&projectId=10']);

      expect(
        await screen.findByText(/Project Advance Paid & Remaining Payments Due/i)
      ).toBeInTheDocument();
      expect(screen.getAllByText('Portal Demo Website').length).toBeGreaterThanOrEqual(1);
      expect(screen.getByText(/₹50,000/i)).toBeInTheDocument();
      expect(screen.getByText(/Remaining Balance Due/i)).toBeInTheDocument();

      await user.click(screen.getByRole('button', { name: /Pay Remaining/i }));
      const dialog = await screen.findByRole('dialog');
      expect(within(dialog).getByLabelText(/Paid Amount/i)).toHaveValue(25000);

      await user.type(within(dialog).getByLabelText(/Transaction Reference \/ UTR/i), 'UTR-REM-202');
      await user.click(within(dialog).getByRole('button', { name: /Submit for Verification/i }));

      await waitFor(() => {
        expect(postSpy).toHaveBeenCalledWith(
          '/api/v1/client/payments',
          expect.objectContaining({
            amount: 25000,
            referenceNumber: 'UTR-REM-202',
            projectId: 10,
          })
        );
      });
    });
  });
});
