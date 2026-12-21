import { QueryClientProvider } from '@tanstack/react-query';
import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { ToastProvider } from '@/components/feedback/ToastProvider';
import { salesQueryKeys } from '@/features/sales/hooks/useSalesQueries';
import { QuotationDetailPage } from '@/features/sales/pages/QuotationDetailPage';
import { QuotationFormPage } from '@/features/sales/pages/QuotationFormPage';
import { QuotationsListPage } from '@/features/sales/pages/QuotationsListPage';
import { http } from '@/services/api/http';
import { createTestQueryClient } from '@/tests/testUtils';

const ENDPOINT = '/api/sales/quotations';

const SAMPLE_QUOTATIONS = [
  {
    id: 'qt-502',
    quotationNumber: 'QT-2026-0502',
    version: 1,
    title: 'ERP & Warehouse Webhook Integration',
    clientId: 'org-202',
    clientName: 'Konkan Marine Logistics',
    contactName: 'Priya Nair',
    contactEmail: 'priya.nair@example.invalid',
    status: 'DRAFT',
    currency: 'INR',
    subtotal: 640000,
    discountTotal: 0,
    taxTotal: 115200,
    grandTotal: 755200,
    balance: 755200,
    paymentStatus: 'NOT_INVOICED',
    issueDate: '2026-03-14',
    validUntil: '2026-04-20',
    terms: 'Net 30 days from milestone acceptance. Excludes third-party hardware.',
    internalNotes: 'Await final confirmation on warehouse barcode hardware specs.',
    ownerName: 'Meera Joshi',
    items: [
      {
        id: 'li-502-1',
        itemName: 'Webhook & ERP Connector Pack',
        description: 'Idempotent event consumers and dead-letter monitoring.',
        quantity: 2,
        unitPrice: 320000,
        lineSubtotal: 640000,
        lineDiscount: 0,
        lineTax: 115200,
        lineTotal: 755200,
      },
    ],
  },
  {
    id: 'qt-503',
    quotationNumber: 'QT-2026-0503',
    version: 2,
    title: 'Multi-Region Cloud DR & Security Audit',
    clientId: 'org-203',
    clientName: 'Deccan FinServe Ltd.',
    contactName: 'Siddharth Rao',
    contactEmail: 'siddharth.rao@example.invalid',
    status: 'APPROVED',
    currency: 'INR',
    subtotal: 190000,
    discountTotal: 19000,
    taxTotal: 30780,
    grandTotal: 201780,
    balance: 201780,
    paymentStatus: 'NOT_INVOICED',
    issueDate: '2026-03-08',
    validUntil: '2026-04-15',
    terms: '50% upon audit kickoff, 50% upon executive remediation report delivery.',
    ownerName: 'Aarav Kulkarni',
    items: [],
  },
];

function renderSalesApp(initialEntries = ['/admin/sales'], queryClient = createTestQueryClient()) {
  return {
    queryClient,
    ...render(
      <MemoryRouter initialEntries={initialEntries}>
        <QueryClientProvider client={queryClient}>
          <ToastProvider>
            <Routes>
              <Route path="/admin/sales" element={<QuotationsListPage />} />
              <Route path="/admin/sales/quotations/new" element={<QuotationFormPage />} />
              <Route path="/admin/sales/quotations/:id" element={<QuotationDetailPage />} />
              <Route path="/admin/sales/quotations/:id/edit" element={<QuotationFormPage />} />
            </Routes>
          </ToastProvider>
        </QueryClientProvider>
      </MemoryRouter>
    ),
  };
}

describe('Phase 5 Sales & Quotations', () => {
  beforeEach(() => {
    vi.unstubAllEnvs();
    vi.restoreAllMocks();
  });

  afterEach(() => {
    vi.unstubAllEnvs();
    vi.restoreAllMocks();
  });

  it('shows API_CONTRACT_PENDING state on list, detail, and form when unconfigured', async () => {
    vi.stubEnv('VITE_SALES_QUOTATIONS_ENDPOINT', '');

    const { unmount } = renderSalesApp(['/admin/sales']);
    expect(await screen.findByText('Quotations API contract pending')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /New Quotation/i })).toBeDisabled();
    expect(screen.getByRole('button', { name: /Try again/i })).toBeInTheDocument();
    expect(screen.queryByText('QT-2026-0501')).not.toBeInTheDocument();
    unmount();

    const detailRender = renderSalesApp(['/admin/sales/quotations/qt-501']);
    expect(await screen.findByText('Quotation detail API contract pending')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /Back to Sales & Quotations/i })).toBeInTheDocument();
    detailRender.unmount();

    renderSalesApp(['/admin/sales/quotations/new']);
    expect(await screen.findByText('Quotations API contract pending')).toBeInTheDocument();
    expect(
      screen.getByRole('button', { name: /Create Quotation & Calculate via Server/i })
    ).toBeDisabled();
  });

  it('lists, filters, clears filters, and paginates quotations via API', async () => {
    vi.stubEnv('VITE_SALES_QUOTATIONS_ENDPOINT', ENDPOINT);
    const user = userEvent.setup();

    vi.spyOn(http, 'get').mockImplementation(async (_url, config = {}) => {
      const { search = '', status, page = 1 } = config.params || {};
      if (search && search.includes('nonexistent')) {
        return {
          data: {
            items: [],
            page: 1,
            pageSize: 5,
            total: 0,
            totalPages: 1,
            capabilities: { canCreate: true, canEdit: true },
          },
        };
      }
      if (status === 'APPROVED') {
        return {
          data: {
            items: [SAMPLE_QUOTATIONS[1]],
            page: 1,
            pageSize: 5,
            total: 1,
            totalPages: 1,
            capabilities: { canCreate: true, canEdit: true },
          },
        };
      }
      if (page === 2) {
        return {
          data: {
            items: [
              {
                ...SAMPLE_QUOTATIONS[1],
                id: 'qt-508',
                quotationNumber: 'QT-2026-0508',
                title: 'Zero-Trust IAM & SSO Rollout',
                status: 'PENDING_APPROVAL',
              },
            ],
            page: 2,
            pageSize: 5,
            total: 6,
            totalPages: 2,
            capabilities: { canCreate: true, canEdit: true },
          },
        };
      }
      return {
        data: {
          items: [SAMPLE_QUOTATIONS[0]],
          page: 1,
          pageSize: 5,
          total: 6,
          totalPages: 2,
          capabilities: { canCreate: true, canEdit: true },
        },
      };
    });

    renderSalesApp(['/admin/sales']);

    expect(await screen.findByText('QT-2026-0502')).toBeInTheDocument();
    expect(screen.getByText(/Page/i).closest('p')).toHaveTextContent('Page 1 of 2');

    // Paginate to page 2
    await user.click(screen.getByRole('button', { name: 'Next page' }));
    await waitFor(() => {
      expect(screen.getByText(/Page/i).closest('p')).toHaveTextContent('Page 2 of 2');
    });
    expect(screen.getByText('QT-2026-0508')).toBeInTheDocument();

    // Filter by APPROVED status
    await user.selectOptions(screen.getByLabelText('Filter by status'), 'APPROVED');
    await waitFor(() => {
      expect(screen.getByText('QT-2026-0503')).toBeInTheDocument();
      expect(screen.queryByText('QT-2026-0502')).not.toBeInTheDocument();
    });

    // Search unmatched -> empty state -> Clear filters
    await user.type(screen.getByLabelText('Search quotations'), 'nonexistent-quote-999');
    expect(await screen.findByText('No quotations match your filters')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Clear filters' }));
    await waitFor(() => {
      expect(screen.getByText('QT-2026-0502')).toBeInTheDocument();
    });
  });

  it('validates line items, adds/removes rows, creates quotation and displays server-returned totals', async () => {
    vi.stubEnv('VITE_SALES_QUOTATIONS_ENDPOINT', ENDPOINT);
    const user = userEvent.setup();
    const queryClient = createTestQueryClient();
    const invalidateSpy = vi.spyOn(queryClient, 'invalidateQueries');

    const postSpy = vi.spyOn(http, 'post').mockResolvedValue({
      data: {
        item: {
          id: 'qt-509',
          quotationNumber: 'QT-2026-0509',
          version: 1,
          title: 'API Gateway Modernization',
          clientName: 'Godavari Logistics',
          contactEmail: 'lead@godavari.example',
          status: 'DRAFT',
          currency: 'INR',
          subtotal: 200000,
          discountTotal: 0,
          taxTotal: 36000,
          grandTotal: 236000,
          balance: 236000,
          paymentStatus: 'NOT_INVOICED',
          items: [
            {
              id: 'li-509-1',
              itemName: 'Architecture Blueprint',
              quantity: 2,
              unitPrice: 100000,
              lineSubtotal: 200000,
              lineDiscount: 0,
              lineTax: 36000,
              lineTotal: 236000,
            },
          ],
        },
        capabilities: { canEdit: true, canSubmitForApproval: true },
      },
    });

    renderSalesApp(['/admin/sales/quotations/new'], queryClient);

    // Submit empty form to trigger Zod validation
    await user.click(
      screen.getByRole('button', { name: /Create Quotation & Calculate via Server/i })
    );
    expect(
      await screen.findByText(/Quotation title must be at least 2 characters/i)
    ).toBeInTheDocument();
    expect(
      screen.getByText(/Client \/ organization must be at least 2 characters/i)
    ).toBeInTheDocument();

    // Fill metadata
    await user.type(screen.getByLabelText(/Quotation title/i), 'API Gateway Modernization');
    await user.type(screen.getByLabelText(/Client \/ organization/i), 'Godavari Logistics');
    await user.type(screen.getByLabelText(/Primary contact email/i), 'lead@godavari.example');

    // Fill first line item
    await user.type(screen.getByLabelText(/Item name/i), 'Architecture Blueprint');
    const qtyInput = screen.getByLabelText(/Quantity/i);
    await user.clear(qtyInput);
    await user.type(qtyInput, '2');
    await user.type(screen.getByLabelText(/Unit price input/i), '100000');

    // Add a second line item, then remove it to test useFieldArray add/remove
    await user.click(screen.getByRole('button', { name: /Add Line Item/i }));
    expect(screen.getByText('Line Item #2')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Remove line item 2' }));
    expect(screen.queryByText('Line Item #2')).not.toBeInTheDocument();

    await user.click(
      screen.getByRole('button', { name: /Create Quotation & Calculate via Server/i })
    );

    const grandTotalMatches = await screen.findAllByText(/2,36,000/);
    expect(grandTotalMatches.length).toBeGreaterThanOrEqual(1);
    expect(screen.getByText(/₹2,00,000/)).toBeInTheDocument();
    expect(screen.getByText(/₹36,000/)).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /View Quotation Detail/i })).toBeInTheDocument();
    expect(postSpy).toHaveBeenCalledWith(ENDPOINT, expect.objectContaining({ title: 'API Gateway Modernization' }));
    expect(invalidateSpy).toHaveBeenCalledWith(
      expect.objectContaining({ queryKey: salesQueryKeys.all })
    );
  });

  it('edits an existing quotation and displays recalculated server-returned totals', async () => {
    vi.stubEnv('VITE_SALES_QUOTATIONS_ENDPOINT', ENDPOINT);
    const user = userEvent.setup();
    const queryClient = createTestQueryClient();
    const invalidateSpy = vi.spyOn(queryClient, 'invalidateQueries');

    vi.spyOn(http, 'get').mockResolvedValue({
      data: {
        item: SAMPLE_QUOTATIONS[0],
        capabilities: { canEdit: true, canSubmitForApproval: true },
      },
    });

    const putSpy = vi.spyOn(http, 'put').mockResolvedValue({
      data: {
        item: {
          ...SAMPLE_QUOTATIONS[0],
          version: 2,
          subtotal: 960000,
          taxTotal: 172800,
          grandTotal: 1132800,
          balance: 1132800,
        },
        capabilities: { canEdit: true, canSubmitForApproval: true },
      },
    });

    renderSalesApp(['/admin/sales/quotations/qt-502/edit'], queryClient);

    expect(
      await screen.findByDisplayValue('ERP & Warehouse Webhook Integration')
    ).toBeInTheDocument();
    expect(screen.getAllByText(/7,55,200/).length).toBeGreaterThanOrEqual(1);

    const qtyInput = screen.getByLabelText(/Quantity/i);
    await user.clear(qtyInput);
    await user.type(qtyInput, '3');

    await user.click(screen.getByRole('button', { name: /Save & Recalculate via Server/i }));

    const updatedMatches = await screen.findAllByText(/11,32,800/);
    expect(updatedMatches.length).toBeGreaterThanOrEqual(1);
    expect(putSpy).toHaveBeenCalledWith(
      `${ENDPOINT}/qt-502`,
      expect.objectContaining({ title: 'ERP & Warehouse Webhook Integration' })
    );
    expect(invalidateSpy).toHaveBeenCalledWith(
      expect.objectContaining({ queryKey: salesQueryKeys.detail('qt-502') })
    );
  });

  it('supports capability-gated approval, send, version history, and printable preview via API', async () => {
    vi.stubEnv('VITE_SALES_QUOTATIONS_ENDPOINT', ENDPOINT);
    const user = userEvent.setup();
    const printSpy = vi.spyOn(window, 'print').mockImplementation(() => {});

    let currentItem = { ...SAMPLE_QUOTATIONS[0] };
    let currentCapabilities = {
      canCreate: true,
      canEdit: true,
      canSubmitForApproval: true,
      canApprove: false,
      canSend: false,
      hasVersionHistory: true,
    };
    const versionHistory = [
      {
        version: 1,
        status: 'DRAFT',
        action: 'CREATED',
        actor: 'Meera Joshi',
        timestamp: '2026-03-14T10:00:00Z',
        note: 'Draft prepared for technical scoping call.',
        grandTotal: 755200,
        currency: 'INR',
      },
    ];

    vi.spyOn(http, 'get').mockImplementation(async (url) => {
      if (url.endsWith('/versions')) {
        return { data: { items: versionHistory } };
      }
      return { data: { item: currentItem, capabilities: currentCapabilities } };
    });

    vi.spyOn(http, 'post').mockImplementation(async (url, body = {}) => {
      if (url.endsWith('/submit-approval')) {
        currentItem = { ...currentItem, status: 'PENDING_APPROVAL', version: 2 };
        currentCapabilities = {
          ...currentCapabilities,
          canSubmitForApproval: false,
          canApprove: true,
        };
        versionHistory.unshift({
          version: 2,
          status: 'PENDING_APPROVAL',
          action: 'SUBMITTED_FOR_APPROVAL',
          actor: 'Meera Joshi',
          timestamp: '2026-03-19T10:00:00Z',
          note: body.comment || 'Submitted for approval.',
          grandTotal: 755200,
          currency: 'INR',
        });
      } else if (url.endsWith('/approve')) {
        currentItem = { ...currentItem, status: 'APPROVED', version: 3 };
        currentCapabilities = {
          ...currentCapabilities,
          canEdit: false,
          canApprove: false,
          canSend: true,
        };
        versionHistory.unshift({
          version: 3,
          status: 'APPROVED',
          action: 'APPROVED',
          actor: 'Vikram Patwardhan',
          timestamp: '2026-03-19T11:00:00Z',
          note: body.comment || 'Approved.',
          grandTotal: 755200,
          currency: 'INR',
        });
      } else if (url.endsWith('/send')) {
        currentItem = { ...currentItem, status: 'SENT', version: 4 };
        versionHistory.unshift({
          version: 4,
          status: 'SENT',
          action: 'SENT',
          actor: 'Meera Joshi',
          timestamp: '2026-03-19T12:00:00Z',
          note: body.message || 'Sent quotation.',
          grandTotal: 755200,
          currency: 'INR',
        });
      }
      return { data: { item: currentItem, capabilities: currentCapabilities } };
    });

    renderSalesApp(['/admin/sales/quotations/qt-502']);

    expect(
      await screen.findByRole('heading', { name: 'ERP & Warehouse Webhook Integration' })
    ).toBeInTheDocument();

    const submitBtn = screen.getByRole('button', { name: /Submit for Approval/i });
    const approveBtn = screen.getByRole('button', { name: /Approve Quotation/i });
    const sendBtn = screen.getByRole('button', { name: /Send \/ Share Quotation/i });

    expect(submitBtn).toBeEnabled();
    expect(approveBtn).toBeDisabled();
    expect(sendBtn).toBeDisabled();

    // 1. Submit for Approval -> status becomes PENDING_APPROVAL, canApprove becomes true
    await user.click(submitBtn);
    await waitFor(() => {
      expect(screen.getByRole('button', { name: /Approve Quotation/i })).toBeEnabled();
    });

    // 2. Approve via dialog -> status becomes APPROVED, canSend becomes true
    await user.click(screen.getByRole('button', { name: /Approve Quotation/i }));
    const approveDialog = await screen.findByRole('dialog');
    await user.type(
      within(approveDialog).getByLabelText(/Approval note/i),
      'Margin and scope approved'
    );
    await user.click(within(approveDialog).getByRole('button', { name: /Confirm Approval/i }));

    await waitFor(() => {
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
      expect(screen.getByRole('button', { name: /Send \/ Share Quotation/i })).toBeEnabled();
    });

    // 3. Send via dialog -> status becomes SENT
    await user.click(screen.getByRole('button', { name: /Send \/ Share Quotation/i }));
    const sendDialog = await screen.findByRole('dialog');
    await user.type(
      within(sendDialog).getByLabelText(/Cover message/i),
      'Sharing approved quotation.'
    );
    await user.click(within(sendDialog).getByRole('button', { name: 'Send Quotation' }));

    await waitFor(() => {
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    });

    // 4. Version History tab shows updated transitions
    await user.click(screen.getByRole('tab', { name: /Version & Status History/i }));
    expect(await screen.findByText(/Margin and scope approved/i)).toBeInTheDocument();
    expect(screen.getByText(/Sharing approved quotation/i)).toBeInTheDocument();

    // 5. Printable Preview tab displays server totals, terms, omits internalNotes, and calls window.print()
    await user.click(screen.getByRole('tab', { name: /Printable Preview/i }));
    const article = await screen.findByRole('article', { name: /Printable quotation preview/i });
    expect(within(article).getByText('QT-2026-0502')).toBeInTheDocument();
    expect(within(article).getAllByText(/7,55,200/).length).toBeGreaterThanOrEqual(1);
    expect(within(article).getByText(/6,40,000/)).toBeInTheDocument();
    expect(within(article).getByText(/Net 30 days from milestone acceptance/i)).toBeInTheDocument();
    expect(
      within(article).queryByText(/Await final confirmation on warehouse barcode hardware specs/i)
    ).not.toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /Print Quotation/i }));
    expect(printSpy).toHaveBeenCalledTimes(1);
  });

  it('gates approve, send, edit, and version history strictly on backend capabilities flags', async () => {
    vi.stubEnv('VITE_SALES_QUOTATIONS_ENDPOINT', ENDPOINT);
    const user = userEvent.setup();

    const getSpy = vi.spyOn(http, 'get').mockResolvedValue({
      data: {
        item: {
          id: 'srv-qt-1',
          quotationNumber: 'QT-SRV-901',
          version: 1,
          title: 'Core Banking Compliance Audit',
          clientName: 'Western Co-op Bank',
          contactName: 'Anil Deshpande',
          contactEmail: 'anil@bank.example',
          status: 'PENDING_APPROVAL',
          currency: 'INR',
          subtotal: 500000,
          discountTotal: 25000,
          taxTotal: 85500,
          grandTotal: 560500,
          balance: 560500,
          paymentStatus: 'UNPAID',
          terms: 'Server-provided commercial terms.',
          internalNotes: 'Confidential internal margin note.',
          items: [
            {
              id: 'srv-li-1',
              itemName: 'Compliance Assessment',
              quantity: 1,
              unitPrice: 500000,
              lineDiscount: 25000,
              lineTax: 85500,
              lineTotal: 560500,
            },
          ],
        },
        capabilities: {
          canCreate: false,
          canEdit: false,
          canSubmitForApproval: false,
          canApprove: false,
          canSend: false,
          hasVersionHistory: false,
        },
      },
    });
    const postSpy = vi.spyOn(http, 'post');

    renderSalesApp(['/admin/sales/quotations/srv-qt-1']);

    expect(
      await screen.findByRole('heading', { name: 'Core Banking Compliance Audit' })
    ).toBeInTheDocument();
    expect(screen.getAllByText(/5,60,500/).length).toBeGreaterThanOrEqual(1);
    expect(screen.getByRole('button', { name: /Edit Quotation/i })).toBeDisabled();
    expect(screen.getByRole('button', { name: /Submit for Approval/i })).toBeDisabled();
    expect(screen.getByRole('button', { name: /Approve Quotation/i })).toBeDisabled();
    expect(screen.getByRole('button', { name: /Send \/ Share Quotation/i })).toBeDisabled();

    // Version history tab shows capability disabled notice and never queries /versions
    await user.click(screen.getByRole('tab', { name: /Version & Status History/i }));
    expect(await screen.findByText('Version history unavailable')).toBeInTheDocument();
    expect(getSpy).toHaveBeenCalledTimes(1);
    expect(postSpy).not.toHaveBeenCalled();
  });

  it('validates opportunityId and validity dates, and updates instead of duplicating on subsequent save after create', async () => {
    vi.stubEnv('VITE_SALES_QUOTATIONS_ENDPOINT', ENDPOINT);
    const user = userEvent.setup();

    const postSpy = vi.spyOn(http, 'post').mockResolvedValue({
      data: {
        item: {
          id: 'qt-601',
          quotationNumber: 'QT-2026-0601',
          version: 1,
          title: 'Security Baseline Review',
          clientName: 'Konkan Marine Logistics',
          status: 'DRAFT',
          currency: 'INR',
          subtotal: 50000,
          discountTotal: 0,
          taxTotal: 9000,
          grandTotal: 59000,
          balance: 59000,
          paymentStatus: 'NOT_INVOICED',
          items: [
            {
              id: 'li-601-1',
              itemName: 'Security Review',
              quantity: 1,
              unitPrice: 50000,
              taxCode: 'GST_18',
              discountCode: 'NONE',
              lineTotal: 59000,
            },
          ],
        },
        capabilities: { canEdit: true, canSubmitForApproval: true },
      },
    });
    const putSpy = vi.spyOn(http, 'put').mockResolvedValue({
      data: {
        item: {
          id: 'qt-601',
          quotationNumber: 'QT-2026-0601',
          version: 2,
          title: 'Security Baseline Review v2',
          clientName: 'Konkan Marine Logistics',
          status: 'DRAFT',
          currency: 'INR',
          subtotal: 50000,
          discountTotal: 0,
          taxTotal: 9000,
          grandTotal: 59000,
          balance: 59000,
          paymentStatus: 'NOT_INVOICED',
          items: [
            {
              id: 'li-601-1',
              itemName: 'Security Review',
              quantity: 1,
              unitPrice: 50000,
              taxCode: 'GST_18',
              discountCode: 'NONE',
              lineTotal: 59000,
            },
          ],
        },
        capabilities: { canEdit: true, canSubmitForApproval: true },
      },
    });

    renderSalesApp(['/admin/sales/quotations/new']);

    await user.type(screen.getByLabelText(/Quotation title/i), 'Security Baseline Review');
    await user.type(screen.getByLabelText(/Client \/ organization/i), 'Konkan Marine Logistics');
    await user.type(screen.getByLabelText(/Linked opportunity ID/i), 'OPP-INVALID');
    await user.type(screen.getByLabelText(/Issue date/i), '2026-12-20');
    await user.type(screen.getByLabelText(/Valid until/i), '2026-12-10');
    await user.type(screen.getByLabelText(/Item name/i), 'Security Review');
    await user.type(screen.getByLabelText(/Unit price input/i), '50000');

    await user.click(
      screen.getByRole('button', { name: /Create Quotation & Calculate via Server/i })
    );

    expect(
      await screen.findByText(/Opportunity ID must be a positive numeric ID/i)
    ).toBeInTheDocument();
    expect(
      screen.getByText(/Valid until date cannot be earlier than issue date/i)
    ).toBeInTheDocument();
    expect(postSpy).not.toHaveBeenCalled();

    // Fix invalid inputs and create quotation
    const oppInput = screen.getByLabelText(/Linked opportunity ID/i);
    await user.clear(oppInput);
    await user.type(oppInput, '101');
    const validUntilInput = screen.getByLabelText(/Valid until/i);
    await user.clear(validUntilInput);
    await user.type(validUntilInput, '2026-12-30');

    await user.click(
      screen.getByRole('button', { name: /Create Quotation & Calculate via Server/i })
    );

    await waitFor(() => expect(postSpy).toHaveBeenCalledTimes(1));
    expect(postSpy).toHaveBeenCalledWith(
      ENDPOINT,
      expect.objectContaining({ opportunityId: 101 })
    );

    // Clicking save a second time on the same page updates qt-601 via PUT instead of POST duplicate
    const titleInput = screen.getByLabelText(/Quotation title/i);
    await user.clear(titleInput);
    await user.type(titleInput, 'Security Baseline Review v2');
    await user.click(
      screen.getByRole('button', { name: /Create Quotation & Calculate via Server/i })
    );

    await waitFor(() => expect(putSpy).toHaveBeenCalledTimes(1));
    expect(postSpy).toHaveBeenCalledTimes(1);
    expect(putSpy).toHaveBeenCalledWith(
      `${ENDPOINT}/qt-601`,
      expect.objectContaining({ title: 'Security Baseline Review v2' })
    );
  });
});
