import { Bell, UserCircle2 } from 'lucide-react';
import { Badge } from '@/components/ui/Badge';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/Card';
import { Skeleton } from '@/components/ui/Skeleton';
import { PortalShellBanner } from '@/features/dashboard/components/PortalShellBanner';
import { StructuralSectionGrid } from '@/features/dashboard/components/StructuralSectionGrid';
import { useDocumentTitle } from '@/hooks/useDocumentTitle';
import {
  CLIENT_NAV_ITEMS,
  getPortalNavigation,
  getPortalNotificationsPath,
  getPortalProfilePath,
} from '@/lib/constants/navigation';
import { PORTALS } from '@/lib/constants/roles';

const CLIENT_SUMMARY_SLOTS = [
  {
    id: 'project-progress',
    title: 'Project Progress Summary',
    description: 'Client-approved milestone timelines and delivery status.',
    status: 'Phase 8 API pending',
  },
  {
    id: 'shared-deliverables',
    title: 'Shared Deliverables Summary',
    description: 'Documents and deliverables explicitly shared for client review.',
    status: 'Phase 8 API pending',
  },
  {
    id: 'quotations-invoices',
    title: 'Commercial & Billing Summary',
    description: 'Approved quotations, contracts, and server-returned payment status.',
    status: 'Phase 8/9 API pending',
  },
  {
    id: 'approvals-support',
    title: 'Approvals & Support Summary',
    description: 'Pending deliverable sign-offs and client support tickets.',
    status: 'Phase 8/9 API pending',
  },
];

/**
 * Phase 3 structural dashboard shell for the Client Portal (`/client`).
 * Strictly scoped to client-visible data: never renders internal notes,
 * private employee records, or internal-only operational sections.
 */
export function ClientDashboardPage({ user = null, isLoading = false }) {
  useDocumentTitle('Client Dashboard');

  const navItems = user ? getPortalNavigation(PORTALS.CLIENT, user) : CLIENT_NAV_ITEMS;
  const moduleItems = navItems.filter((item) => !item.end);

  return (
    <div className="space-y-6">
      <PortalShellBanner
        title="Client Dashboard"
        subtitle="Client-visible engagement workspace for project progress, milestones, shared deliverables, quotations, invoices, approvals, and support."
        portalBadge="Client-Visible Workspace"
        badgeVariant="success"
        phaseBadge="Phase 3 Structural Shell"
        user={user}
        isLoading={isLoading}
        boundaryTitle="Client-Visible Data Scope"
        boundaryMessage="Only client-approved project updates, shared deliverables, commercial documents, and client support conversations scoped to your organization are displayed here."
        boundaryVariant="success"
        apiReadinessTitle="API Contract Pending"
        apiReadinessMessage="Live milestone progress, invoice balances, and support updates will appear once client portal APIs are connected. No placeholder figures are displayed."
        primaryAction={{
          label: 'Notifications',
          to: getPortalNotificationsPath(PORTALS.CLIENT),
          icon: Bell,
        }}
        secondaryAction={{
          label: 'Profile',
          to: getPortalProfilePath(PORTALS.CLIENT),
          icon: UserCircle2,
        }}
      />

      <section aria-labelledby="client-summary-heading" className="space-y-4">
        <div>
          <h2 id="client-summary-heading" className="text-lg font-semibold text-navy-950">
            Engagement Summary Slots
          </h2>
          <p className="text-sm text-ink-muted">
            Client-scoped overview containers awaiting backend engagement data.
          </p>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {CLIENT_SUMMARY_SLOTS.map((slot) => (
            <Card key={slot.id}>
              <CardHeader className="space-y-1.5 pb-3">
                <div className="flex items-center justify-between gap-2">
                  <CardTitle className="text-base">{slot.title}</CardTitle>
                  <Badge variant="success">Client-Visible</Badge>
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
        heading="Client Engagement Modules"
        description="Client-visible module entry points synchronized with Client portal navigation."
        items={moduleItems}
        isLoading={isLoading}
        headingId="client-modules-heading"
        emptyTitle="No Client modules available"
        emptyDescription="Your current account permissions do not include Client portal modules."
      />
    </div>
  );
}
