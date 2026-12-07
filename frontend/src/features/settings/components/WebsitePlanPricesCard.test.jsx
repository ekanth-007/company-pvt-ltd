import { QueryClientProvider } from '@tanstack/react-query';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { ToastProvider } from '@/components/feedback/ToastProvider';
import { AuthContext } from '@/features/auth/providers/AuthProvider';
import { WebsitePlanPricesCard } from '@/features/settings/components/WebsitePlanPricesCard';
import * as settingsService from '@/features/settings/services/settingsService';
import { PricingPage } from '@/features/website/pages/PricingPage';
import * as publicWebsiteService from '@/features/website/services/publicWebsiteService';
import { createTestQueryClient } from '@/tests/testUtils';

function renderPricesCard(user) {
  const queryClient = createTestQueryClient();
  return render(
    <QueryClientProvider client={queryClient}>
      <AuthContext.Provider value={{ user }}>
        <ToastProvider>
          <MemoryRouter>
            <WebsitePlanPricesCard />
          </MemoryRouter>
        </ToastProvider>
      </AuthContext.Provider>
    </QueryClientProvider>
  );
}

describe('WebsitePlanPricesCard & live PricingPage sync', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  it('hides website price controls for non-SUPER_ADMIN roles', () => {
    const fetchSpy = vi.spyOn(settingsService, 'fetchCmsSettings');

    for (const user of [
      null,
      { id: 2, role: 'ADMIN', roles: ['ADMIN'], permissions: ['settings:write'] },
      { id: 3, role: 'PROJECT_MANAGER', roles: ['PROJECT_MANAGER'], permissions: ['projects:read'] },
    ]) {
      const { unmount } = renderPricesCard(user);
      expect(screen.queryByText(/Custom Website Plan Pricing/i)).not.toBeInTheDocument();
      unmount();
    }

    expect(fetchSpy).not.toHaveBeenCalled();
  });

  it('loads and updates the 4 custom website plan prices for SUPER_ADMIN', async () => {
    const user = userEvent.setup();
    vi.spyOn(settingsService, 'fetchCmsSettings').mockResolvedValue({
      configured: true,
      hasCmsApi: true,
      item: {
        siteTitle: 'Friendship Partner Portal',
        metaDescription: 'Enterprise engineering',
        announcementBannerEnabled: true,
        announcementBannerText: 'ISO Ready',
        maintenanceMode: false,
        basicPlanPrice: '₹2,500',
        standardPlanPrice: '₹4,999',
        premiumPlanPrice: '₹12,999',
        enterprisePlanPrice: '₹24,999+',
      },
      capabilities: { hasCmsApi: true, canEditCms: true, canEditWebsitePrices: true },
    });

    const updateSpy = vi.spyOn(settingsService, 'updateCmsSettings').mockResolvedValue({
      item: {
        siteTitle: 'Friendship Partner Portal',
        basicPlanPrice: '₹3,499',
        standardPlanPrice: '₹5,999',
        premiumPlanPrice: '₹14,999',
        enterprisePlanPrice: '₹29,999+',
      },
    });

    renderPricesCard({
      id: 1,
      role: 'SUPER_ADMIN',
      roles: ['SUPER_ADMIN'],
      permissions: ['*'],
    });

    const basicInput = await screen.findByDisplayValue('₹2,500');

    await user.clear(basicInput);
    await user.type(basicInput, '₹3,499');

    await user.click(screen.getByRole('button', { name: /Save Website Prices/i }));

    await waitFor(() => expect(updateSpy).toHaveBeenCalledTimes(1));
    expect(updateSpy.mock.calls[0][0]).toEqual({
      siteTitle: 'Friendship Partner Portal',
      metaDescription: 'Enterprise engineering',
      announcementBannerEnabled: true,
      announcementBannerText: 'ISO Ready',
      maintenanceMode: false,
      basicPlanPrice: '₹3,499',
      standardPlanPrice: '₹4,999',
      premiumPlanPrice: '₹12,999',
      enterprisePlanPrice: '₹24,999+',
    });
  });

  it('displays live website plan prices on public PricingPage when returned by public API', async () => {
    vi.spyOn(publicWebsiteService, 'fetchPublicWebsitePlans').mockResolvedValue({
      basicPlanPrice: '₹3,499',
      standardPlanPrice: '₹5,999',
      premiumPlanPrice: '₹14,999',
      enterprisePlanPrice: '₹29,999+',
    });

    const queryClient = createTestQueryClient();
    render(
      <QueryClientProvider client={queryClient}>
        <MemoryRouter initialEntries={['/pricing']}>
          <Routes>
            <Route path="/pricing" element={<PricingPage />} />
          </Routes>
        </MemoryRouter>
      </QueryClientProvider>
    );

    expect(await screen.findByText('₹3,499')).toBeInTheDocument();
    expect(screen.getByText('₹5,999')).toBeInTheDocument();
    expect(screen.getByText('₹14,999')).toBeInTheDocument();
    expect(screen.getByText('₹29,999+')).toBeInTheDocument();
  });
});
