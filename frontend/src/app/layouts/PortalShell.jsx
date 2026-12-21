import * as React from 'react';
import { Link, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { QueryClient, QueryClientContext, useQuery } from '@tanstack/react-query';
import { Bell, ChevronDown, ChevronRight, LogOut, Menu, User } from 'lucide-react';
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
import { useOptionalAuth } from '@/features/auth/hooks/useAuth';
import { ROLE_LABELS } from '@/features/auth/services/authService';
import { CLIENT_PORTAL_QUERY_KEYS } from '@/features/clientPortal/hooks/useClientPortalQueries';
import {
  getClientPortalConfig,
  getClientUnreadNotificationsCount,
} from '@/features/clientPortal/services/clientPortalService';
import { EMPLOYEE_QUERY_KEYS } from '@/features/employee/hooks/useEmployeeQueries';
import {
  getEmployeeConfig,
  getEmployeeUnreadNotificationsCount,
} from '@/features/employee/services/employeeService';
import { ADMIN_NOTIFICATIONS_QUERY_KEYS } from '@/features/notifications/hooks/useNotificationsQueries';
import {
  getAdminNotificationsConfig,
  getAdminUnreadNotificationsCount,
} from '@/features/notifications/services/notificationsService';
import { useBlueprintReveal } from '@/hooks/useBlueprintReveal';
import { getPortalNotificationsPath, getPortalProfilePath } from '@/lib/constants/navigation';
import { PORTALS } from '@/lib/constants/roles';
import { cn } from '@/lib/utils/cn';

const PORTAL_UNREAD_STRATEGIES = Object.freeze({
  [PORTALS.ADMIN]: {
    queryKey: ADMIN_NOTIFICATIONS_QUERY_KEYS.unreadCount(),
    isConfigured: () => getAdminNotificationsConfig().isConfigured,
    queryFn: getAdminUnreadNotificationsCount,
  },
  [PORTALS.EMPLOYEE]: {
    queryKey: EMPLOYEE_QUERY_KEYS.notifications.unreadCount(),
    isConfigured: () => getEmployeeConfig().hasNotificationsContract,
    queryFn: getEmployeeUnreadNotificationsCount,
  },
  [PORTALS.CLIENT]: {
    queryKey: CLIENT_PORTAL_QUERY_KEYS.notifications.unreadCount(),
    isConfigured: () => getClientPortalConfig().hasNotificationsContract,
    queryFn: getClientUnreadNotificationsCount,
  },
});

const UNREAD_POLL_INTERVAL_MS = 30_000;

function usePortalUnreadNotificationsCount(portal, user) {
  const contextQueryClient = React.useContext(QueryClientContext);
  const [fallbackQueryClient] = React.useState(
    () =>
      contextQueryClient ||
      new QueryClient({
        defaultOptions: {
          queries: { retry: false, refetchOnWindowFocus: false },
        },
      })
  );

  const strategy = PORTAL_UNREAD_STRATEGIES[portal] || null;
  const enabled = Boolean(user && strategy && strategy.isConfigured());

  const query = useQuery(
    {
      queryKey: strategy ? strategy.queryKey : ['portal-notifications', portal || 'none', 'unread-count'],
      queryFn: () => strategy.queryFn(),
      enabled,
      retry: false,
      refetchInterval: enabled ? UNREAD_POLL_INTERVAL_MS : false,
    },
    contextQueryClient || fallbackQueryClient
  );

  return enabled ? Number(query.data?.unreadCount || 0) : 0;
}

function PortalNavList({ navItems = [], onNavigate }) {
  const { pathname } = useLocation();
  const [expandedGroups, setExpandedGroups] = React.useState(() => {
    const initial = {};
    navItems.forEach((item) => {
      if (Array.isArray(item.children) && item.children.length > 0 && pathname.startsWith(item.to)) {
        initial[item.id || item.to] = true;
      }
    });
    return initial;
  });

  React.useEffect(() => {
    navItems.forEach((item) => {
      if (Array.isArray(item.children) && item.children.length > 0 && pathname.startsWith(item.to)) {
        const key = item.id || item.to;
        setExpandedGroups((prev) => (prev[key] ? prev : { ...prev, [key]: true }));
      }
    });
  }, [pathname, navItems]);

  const toggleGroup = (key) => {
    setExpandedGroups((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  return (
    <nav
      aria-label="Portal navigation"
      className="flex min-h-0 flex-1 flex-col gap-1 overflow-y-auto overscroll-contain px-3 py-4"
    >
      {navItems.map((item) => {
        const children = Array.isArray(item.children) ? item.children : [];
        if (children.length === 0) {
          return (
            <NavLinkItem
              key={item.to}
              to={item.to}
              icon={item.icon}
              label={item.label}
              end={item.end}
              onClick={onNavigate}
            />
          );
        }

        const key = item.id || item.to;
        const isGroupActive = pathname.startsWith(item.to);
        const isExpanded = Boolean(expandedGroups[key]);
        const GroupIcon = item.icon;

        return (
          <div key={key} className="flex flex-col gap-0.5">
            <button
              type="button"
              onClick={() => toggleGroup(key)}
              aria-expanded={isExpanded}
              className={cn(
                'group flex w-full items-center justify-between gap-2 rounded-lg border border-transparent px-3 py-2.5 text-left text-sm font-medium transition-[background-color,border-color,color] duration-200 ease-out focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-blue focus-visible:ring-offset-2',
                isGroupActive
                  ? 'border-brand-blue/10 bg-brand-blue/10 text-brand-blue font-semibold'
                  : 'text-ink-primary hover:bg-surface-canvas hover:text-navy-950'
              )}
            >
              <span className="flex min-w-0 items-center gap-2.5">
                {GroupIcon ? <GroupIcon className="h-4 w-4 shrink-0" aria-hidden="true" /> : null}
                <span className="truncate">{item.label}</span>
              </span>
              {isExpanded ? (
                <ChevronDown className="h-4 w-4 shrink-0 opacity-70" aria-hidden="true" />
              ) : (
                <ChevronRight className="h-4 w-4 shrink-0 opacity-70" aria-hidden="true" />
              )}
            </button>
            {isExpanded ? (
              <div className="ml-3 flex flex-col gap-0.5 border-l border-surface-border pl-2.5 py-1">
                {children.map((child) => (
                  <NavLinkItem
                    key={child.to}
                    to={child.to}
                    icon={child.icon}
                    label={child.label}
                    end={child.end}
                    onClick={onNavigate}
                    className="py-1.5 text-xs"
                  />
                ))}
              </div>
            ) : null}
          </div>
        );
      })}
    </nav>
  );
}

/**
 * Shared responsive shell for Admin, Employee, and Client portals.
 * Desktop: persistent sidebar + topbar + breadcrumbs.
 * Mobile: responsive drawer navigation + topbar.
 */
export function PortalShell({
  portal,
  portalName,
  portalBadge,
  badgeVariant = 'info',
  sidebarSubtitle = 'Workspace navigation',
  navItems = [],
  breadcrumbs = [],
  userLabel = 'Session pending',
  signInPath = '/auth/sign-in',
  brandTo = '/',
  hidePublicWebsiteLink = false,
  children,
}) {
  const [mobileOpen, setMobileOpen] = React.useState(false);
  const portalContentRef = React.useRef(null);
  useBlueprintReveal(portalContentRef, {
    hero: false,
    staggerSelector: '.bp-portal-main > *',
    staggerMs: 40,
    triggerKey: portal,
  });
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const auth = useOptionalAuth();
  const user = auth?.user ?? null;

  const notificationsPath = getPortalNotificationsPath(portal);
  const profilePath = getPortalProfilePath(portal);
  const displayName = user?.name || userLabel;
  const roleLabel = user?.role ? ROLE_LABELS[user.role] || user.role : null;
  const unreadCount = usePortalUnreadNotificationsCount(portal, user);
  const hasUnreadNotifications = unreadCount > 0;

  const handleSignOut = async () => {
    try {
      if (auth?.signOut) {
        await auth.signOut();
      }
    } catch {
      // AuthProvider clears local session state even if server sign-out fails
    } finally {
      navigate(signInPath, { replace: true });
    }
  };

  return (
    <div className="flex min-h-screen bg-surface-canvas text-ink-primary">
      <a href="#main-content" className="skip-link">
        Skip to main content
      </a>

      {/* Desktop Sidebar */}
      <aside className="hidden border-r border-surface-border bg-surface-white lg:sticky lg:top-0 lg:flex lg:h-screen lg:w-64 lg:shrink-0 lg:flex-col lg:overflow-hidden">
        <div className="flex h-16 shrink-0 items-center justify-between border-b border-surface-border px-5">
          <Link
            to={brandTo}
            className="group flex items-center gap-2.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-blue"
          >
            <span className="home-blueprint__num flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-brand-blue to-brand-cyan text-sm font-bold text-navy-950 shadow-soft transition-[transform,box-shadow] duration-200 ease-out group-hover:-translate-y-0.5 group-hover:shadow-elevated">
              F
            </span>
            <div className="leading-tight">
              <span className="type-section-heading block text-sm font-semibold text-navy-950 transition-colors duration-200 group-hover:text-brand-blue">
                Friendship
              </span>
              <span className="block text-xs font-medium text-ink-muted">{portalName}</span>
            </div>
          </Link>
        </div>
        <div className="shrink-0 border-b border-surface-border bg-surface-canvas px-5 py-2.5">
          <p className="text-xs font-medium text-ink-muted">{sidebarSubtitle}</p>
        </div>
        <PortalNavList navItems={navItems} />
      </aside>

      {/* Main Column */}
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 flex h-16 items-center justify-between gap-3 border-b border-surface-border/80 bg-surface-white/90 px-4 shadow-soft backdrop-blur-xl sm:px-6">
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
              asChild
              variant="ghost"
              aria-label="Notifications"
              title={
                hasUnreadNotifications
                  ? `Notifications (${unreadCount} unread)`
                  : 'Notifications'
              }
            >
              <Link to={notificationsPath} className="relative">
                <Bell className="h-4 w-4 text-ink-muted" aria-hidden="true" />
                {hasUnreadNotifications ? (
                  <span
                    data-testid="notifications-unread-dot"
                    aria-hidden="true"
                    className="pointer-events-none absolute right-1.5 top-1.5 flex h-2.5 w-2.5"
                  >
                    <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-75" />
                    <span className="relative inline-flex h-2.5 w-2.5 rounded-full bg-emerald-500 ring-2 ring-surface-white" />
                  </span>
                ) : null}
              </Link>
            </IconButton>

            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <button
                  type="button"
                  aria-label="Account menu"
                  className="inline-flex min-h-[40px] items-center gap-2 rounded-lg border border-surface-border bg-surface-white px-3 py-1.5 text-xs font-medium text-ink-primary transition-[background-color,border-color,box-shadow] duration-200 ease-out hover:border-navy-800/40 hover:bg-surface-canvas hover:shadow-soft focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-blue"
                >
                  <User className="h-4 w-4 text-ink-muted" aria-hidden="true" />
                  <span className="hidden max-w-[140px] truncate sm:inline">{displayName}</span>
                  {roleLabel ? (
                    <Badge variant="neutral" className="hidden md:inline-flex">
                      {roleLabel}
                    </Badge>
                  ) : null}
                </button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-60">
                <DropdownMenuLabel className="space-y-1">
                  <div className="flex items-center justify-between gap-2">
                    <span className="truncate font-semibold text-navy-950">{displayName}</span>
                    {roleLabel ? <Badge variant="info">{roleLabel}</Badge> : null}
                  </div>
                  {user?.email ? (
                    <p className="truncate text-[11px] font-normal text-ink-muted">{user.email}</p>
                  ) : null}
                </DropdownMenuLabel>
                <DropdownMenuSeparator />
                <DropdownMenuItem asChild>
                  <Link to={profilePath}>Profile</Link>
                </DropdownMenuItem>
                <DropdownMenuItem asChild>
                  <Link to={notificationsPath}>Notifications</Link>
                </DropdownMenuItem>
                {!hidePublicWebsiteLink ? (
                  <DropdownMenuItem asChild>
                    <Link to="/">Public Website</Link>
                  </DropdownMenuItem>
                ) : null}
                <DropdownMenuSeparator />
                {user ? (
                  <DropdownMenuItem onSelect={handleSignOut}>
                    <LogOut className="h-4 w-4 text-ink-muted" aria-hidden="true" />
                    <span>Sign Out</span>
                  </DropdownMenuItem>
                ) : (
                  <DropdownMenuItem asChild>
                    <Link to={signInPath}>Sign In</Link>
                  </DropdownMenuItem>
                )}
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        </header>

        <main ref={portalContentRef} id="main-content" className="flex-1 p-4 sm:p-6 lg:p-8">
          <div key={pathname} className="bp-portal-main bp-page-transition mx-auto max-w-7xl">
            {children ?? <Outlet />}
          </div>
        </main>
      </div>
    </div>
  );
}
