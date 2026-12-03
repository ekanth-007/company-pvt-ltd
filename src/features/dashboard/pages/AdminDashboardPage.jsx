import { Bell, Settings } from 'lucide-react';
import { Badge } from '@/components/ui/Badge';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/Card';
import { Skeleton } from '@/components/ui/Skeleton';
import { PortalShellBanner } from '@/features/dashboard/components/PortalShellBanner';
import { StructuralSectionGrid } from '@/features/dashboard/components/StructuralSectionGrid';
import { useDocumentTitle } from '@/hooks/useDocumentTitle';
import {
  ADMIN_NAV_ITEMS,
  getPortalNavigation,
  getPortalNotificationsPath,
  getPortalProfilePath,
} from '@/lib/constants/navigation';
import { PORTALS } from '@/lib/constants/roles';

const ADMIN_SUMMARY_SLOTS = [
  {
    id: 'crm-pipeline',
    title: 'CRM & Enquiries Summary',
    description: 'Inbound enquiries, qualified leads, and pipeline movement.',
    status: 'Phase 4 API pending',
  },
  {
    id: 'sales-quotations',
    title: 'Quotations & Approvals Summary',
    description: 'Server-calculated quotation totals and approval status.',
    status: 'Phase 5 API pending',
  },
  {
    id: 'delivery-projects',
    title: 'Active Delivery Summary',
    description: 'Active delivery milestones, blockers, and workload.',
    status: 'Phase 6 API pending',
  },
  {
    id: 'support-billing',
    title: 'Support & Billing Summary',
    description: 'Open support queues, invoices, and payment statuses.',
    status: 'Phase 9 API pending',
  },
];

/**
 * Phase 3 structural dashboard shell for the Admin/Business Portal (`/admin`).
 * Module entry cards mirror `navigation.js` and adapt to backend-returned roles/permissions.
 */
export function AdminDashboardPage({ user = null, isLoading = false }) {
  useDocumentTitle('Admin Dashboard');

  const navItems = user ? getPortalNavigation(PORTALS.ADMIN, user) : ADMIN_NAV_ITEMS;
  const moduleItems = navItems.filter((item) => !item.end);

  return (
    <div className="space-y-6">
      <PortalShellBanner
        title="Admin Dashboard"
        subtitle="Unified business management shell for CRM, sales, project delivery, support, billing, reports, and platform administration."
        portalBadge="Internal Staff"
        badgeVariant="internal"
        phaseBadge="Phase 3 Structural Shell"
        user={user}
        isLoading={isLoading}
        boundaryTitle="Backend-Authoritative Access"
        boundaryMessage="Role-based navigation and route wrappers are usability controls only. The Spring Boot backend authorizes every protected resource, action, and financial calculation."
        boundaryVariant="info"
        apiReadinessTitle="API Contract Pending"
        apiReadinessMessage="Operational KPIs, trend charts, and recent activity feeds will populate once backend reporting and CRM endpoints are connected. No hardcoded metrics are displayed."
        primaryAction={{
          label: 'Notifications',
          to: getPortalNotificationsPath(PORTALS.ADMIN),
          icon: Bell,
        }}
        secondaryAction={{
          label: 'Profile',
          to: getPortalProfilePath(PORTALS.ADMIN),
          icon: Settings,
        }}
      />

      <section aria-labelledby="admin-summary-heading" className="space-y-4">
        <div>
          <h2 id="admin-summary-heading" className="text-lg font-semibold text-navy-950">
            Operational Summary Slots
          </h2>
          <p className="text-sm text-ink-muted">
            Structural KPI containers awaiting server-sourced metrics from upcoming feature phases.
          </p>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {ADMIN_SUMMARY_SLOTS.map((slot) => (
            <Card key={slot.id}>
              <CardHeader className="space-y-1.5 pb-3">
                <div className="flex items-center justify-between gap-2">
                  <CardTitle className="text-base">{slot.title}</CardTitle>
                  <Badge variant="neutral">Slot</Badge>
                </div>
                <CardDescription>{slot.description}</CardDescription>
              </CardHeader>
              <CardContent className="space-y-2.5">
                <div className="space-y-1.5" aria-hidden="true">
                  <Skeleton className="h-6 w-24" />
                  <Skeleton className="h-3 w-full" />
                </div>
                <p className="text-xs font-medium text-ink-muted">{slot.status}</p>
              </CardContent>
            </Card>
          ))}
        </div>
      </section>

      <StructuralSectionGrid
        heading="Admin Workspace Modules"
        description="Role-aware entry points synchronized with Admin portal navigation."
        items={moduleItems}
        isLoading={isLoading}
        headingId="admin-modules-heading"
        emptyTitle="No Admin modules assigned"
        emptyDescription="Your current role or permission set does not include Admin portal modules."
      />
    </div>
  );
}
