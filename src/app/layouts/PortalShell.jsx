import * as React from 'react';
import { Link, Outlet } from 'react-router-dom';
import { Bell, Menu, User } from 'lucide-react';
import { Badge } from '@/components/ui/Badge';
import { IconButton } from '@/components/ui/Button';
import {
  Drawer,
  DrawerContent,
  DrawerDescription,
  DrawerHeader,
  DrawerTitle,
  DrawerTrigger,
} from '@/components/ui/Drawer';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/DropdownMenu';
import { Breadcrumbs } from '@/components/navigation/Breadcrumbs';
import { NavLinkItem } from '@/components/navigation/NavLinkItem';

function PortalNavList({ navItems = [], onNavigate }) {
  return (
    <nav aria-label="Portal navigation" className="flex flex-1 flex-col gap-1 px-3 py-4">
      {navItems.map((item) => (
        <NavLinkItem
          key={item.to}
          to={item.to}
          icon={item.icon}
          label={item.label}
          end={item.end}
          onClick={onNavigate}
        />
      ))}
    </nav>
  );
}

/**
 * Shared responsive shell for Admin, Employee, and Client portals.
 * Desktop: persistent sidebar + topbar + breadcrumbs.
 * Mobile: responsive drawer navigation + topbar.
 */
export function PortalShell({
  portalName,
  portalBadge,
  badgeVariant = 'info',
  sidebarSubtitle = 'Workspace navigation',
  navItems = [],
  breadcrumbs = [],
  userLabel = 'Session pending',
  signInPath = '/auth/sign-in',
  children,
}) {
  const [mobileOpen, setMobileOpen] = React.useState(false);

  return (
    <div className="flex min-h-screen bg-surface-canvas text-ink-primary">
      <a href="#main-content" className="skip-link">
        Skip to main content
      </a>

      {/* Desktop Sidebar */}
      <aside className="hidden w-64 shrink-0 flex-col border-r border-surface-border bg-surface-white lg:flex">
        <div className="flex h-16 items-center justify-between border-b border-surface-border px-5">
          <Link
            to="/"
            className="flex items-center gap-2.5 rounded-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-blue"
          >
            <span className="flex h-8 w-8 items-center justify-center rounded-md bg-navy-950 text-sm font-bold text-white">
              F
            </span>
            <div className="leading-tight">
              <span className="block text-sm font-bold text-navy-950">Friendship</span>
              <span className="block text-[11px] font-medium text-ink-muted">{portalName}</span>
            </div>
          </Link>
        </div>
        <div className="border-b border-surface-border px-5 py-2.5">
          <p className="text-[11px] font-semibold uppercase tracking-wider text-ink-muted">
            {sidebarSubtitle}
          </p>
        </div>
        <PortalNavList navItems={navItems} />
      </aside>

      {/* Main Column */}
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 flex h-16 items-center justify-between gap-3 border-b border-surface-border bg-surface-white px-4 sm:px-6">
          <div className="flex min-w-0 items-center gap-3">
            {/* Mobile Drawer Trigger */}
            <Drawer open={mobileOpen} onOpenChange={setMobileOpen}>
              <DrawerTrigger asChild>
                <IconButton
                  variant="outline"
                  className="lg:hidden"
                  aria-label={`Open ${portalName} menu`}
                >
                  <Menu className="h-5 w-5" aria-hidden="true" />
                </IconButton>
              </DrawerTrigger>
              <DrawerContent side="left" closeLabel={`Close ${portalName} menu`}>
                <DrawerHeader>
                  <DrawerTitle>Friendship — {portalName}</DrawerTitle>
                  <DrawerDescription>{sidebarSubtitle}</DrawerDescription>
                </DrawerHeader>
                <PortalNavList navItems={navItems} onNavigate={() => setMobileOpen(false)} />
              </DrawerContent>
            </Drawer>

            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <span className="truncate text-sm font-semibold text-navy-950 lg:hidden">
                  {portalName}
                </span>
                {portalBadge ? <Badge variant={badgeVariant}>{portalBadge}</Badge> : null}
              </div>
              <Breadcrumbs items={breadcrumbs} className="hidden sm:block" />
            </div>
          </div>

          <div className="flex items-center gap-2">
            <IconButton
              variant="ghost"
              aria-label="Notifications"
              title="Notifications (available after Phase 3 auth & API integration)"
            >
              <Bell className="h-4 w-4 text-ink-muted" aria-hidden="true" />
            </IconButton>

            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <button
                  type="button"
                  aria-label="Account menu"
                  className="inline-flex items-center gap-2 rounded-md border border-surface-border bg-surface-white px-2.5 py-1.5 text-xs font-medium text-ink-primary transition-colors hover:bg-surface-canvas focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-blue"
                >
                  <User className="h-4 w-4 text-ink-muted" aria-hidden="true" />
                  <span className="hidden sm:inline">{userLabel}</span>
                </button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end">
                <DropdownMenuLabel>{portalName}</DropdownMenuLabel>
                <DropdownMenuSeparator />
                <DropdownMenuItem asChild>
                  <Link to={signInPath}>Auth Placeholder</Link>
                </DropdownMenuItem>
                <DropdownMenuItem asChild>
                  <Link to="/">Public Website</Link>
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        </header>

        <main id="main-content" className="flex-1 p-4 sm:p-6 lg:p-8">
          <div className="mx-auto max-w-7xl">{children ?? <Outlet />}</div>
        </main>
      </div>
    </div>
  );
}
