import * as React from 'react';
import { Link, NavLink, Outlet } from 'react-router-dom';
import { ChevronDown, Menu } from 'lucide-react';
import { Button, IconButton } from '@/components/ui/Button';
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
  DropdownMenuTrigger,
} from '@/components/ui/DropdownMenu';
import { cn } from '@/lib/utils/cn';

const PRIMARY_NAV_LINKS = [
  { to: '/', label: 'Home', end: true },
  { to: '/services', label: 'Services' },
  { to: '/it-consulting', label: 'IT Consulting' },
  { to: '/industries', label: 'Industries' },
  { to: '/portfolio', label: 'Portfolio' },
  { to: '/pricing', label: 'Pricing' },
  { to: '/about', label: 'About' },
];

const MORE_NAV_LINKS = [
  { to: '/technologies', label: 'Technologies' },
  { to: '/case-studies', label: 'Case Studies' },
  { to: '/blog', label: 'Blog & Insights' },
  { to: '/careers', label: 'Careers' },
  { to: '/faq', label: 'FAQ' },
  { to: '/contact', label: 'Contact' },
];

const MOBILE_NAV_LINKS = [
  ...PRIMARY_NAV_LINKS,
  ...MORE_NAV_LINKS.filter((item) => item.to !== '/contact'),
  { to: '/contact', label: 'Contact' },
];

export function PublicLayout({ children }) {
  const [mobileOpen, setMobileOpen] = React.useState(false);

  return (
    <div className="flex min-h-screen flex-col bg-surface-canvas text-ink-primary">
      <a href="#main-content" className="skip-link">
        Skip to main content
      </a>

      <header className="sticky top-0 z-30 border-b border-surface-border bg-surface-white/95 backdrop-blur">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
          <Link
            to="/"
            className="flex items-center gap-2.5 rounded-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-blue"
          >
            <span className="flex h-9 w-9 items-center justify-center rounded-md bg-navy-950 text-sm font-bold text-white">
              F
            </span>
            <div className="leading-tight">
              <span className="block text-base font-bold tracking-tight text-navy-950">
                Friendship
              </span>
              <span className="hidden text-[11px] font-medium text-ink-muted sm:block">
                IT Services &amp; Consulting
              </span>
            </div>
          </Link>

          <nav aria-label="Primary navigation" className="hidden items-center gap-1 lg:flex">
            {PRIMARY_NAV_LINKS.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.end}
                className={({ isActive }) =>
                  cn(
                    'rounded-md px-2.5 py-2 text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-blue',
                    isActive
                      ? 'bg-brand-blue/10 text-brand-blue'
                      : 'text-ink-primary hover:bg-surface-canvas hover:text-navy-950'
                  )
                }
              >
                {item.label}
              </NavLink>
            ))}

            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <button
                  type="button"
                  className="inline-flex items-center gap-1 rounded-md px-2.5 py-2 text-sm font-medium text-ink-primary transition-colors hover:bg-surface-canvas hover:text-navy-950 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-blue"
                >
                  <span>Explore</span>
                  <ChevronDown className="h-3.5 w-3.5 text-ink-muted" aria-hidden="true" />
                </button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="start">
                {MORE_NAV_LINKS.map((item) => (
                  <DropdownMenuItem key={item.to} asChild>
                    <Link to={item.to}>{item.label}</Link>
                  </DropdownMenuItem>
                ))}
              </DropdownMenuContent>
            </DropdownMenu>
          </nav>

          <div className="flex items-center gap-2">
            <Button asChild variant="outline" size="sm" className="hidden sm:inline-flex">
              <Link to="/auth/sign-in">Portal Sign In</Link>
            </Button>
            <Button asChild variant="primary" size="sm" className="hidden md:inline-flex">
              <Link to="/contact">Start an Enquiry</Link>
            </Button>

            <Drawer open={mobileOpen} onOpenChange={setMobileOpen}>
              <DrawerTrigger asChild>
                <IconButton
                  variant="outline"
                  className="lg:hidden"
                  aria-label="Open navigation menu"
                >
                  <Menu className="h-5 w-5" aria-hidden="true" />
                </IconButton>
              </DrawerTrigger>
              <DrawerContent side="right" closeLabel="Close navigation menu">
                <DrawerHeader>
                  <DrawerTitle>Friendship</DrawerTitle>
                  <DrawerDescription>
                    Building Strong Connections Through Technology
                  </DrawerDescription>
                </DrawerHeader>
                <nav
                  aria-label="Mobile navigation"
                  className="flex flex-1 flex-col gap-1 overflow-y-auto p-4"
                >
                  {MOBILE_NAV_LINKS.map((item) => (
                    <NavLink
                      key={item.to}
                      to={item.to}
                      end={item.end}
                      onClick={() => setMobileOpen(false)}
                      className={({ isActive }) =>
                        cn(
                          'rounded-md px-3 py-2 text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-blue',
                          isActive
                            ? 'bg-brand-blue/10 text-brand-blue'
                            : 'text-ink-primary hover:bg-surface-canvas'
                        )
                      }
                    >
                      {item.label}
                    </NavLink>
                  ))}
                  <div className="mt-4 flex flex-col gap-2 border-t border-surface-border pt-4">
                    <Button asChild variant="outline" onClick={() => setMobileOpen(false)}>
                      <Link to="/auth/sign-in">Portal Sign In</Link>
                    </Button>
                    <Button asChild variant="primary" onClick={() => setMobileOpen(false)}>
                      <Link to="/contact">Start an Enquiry</Link>
                    </Button>
                  </div>
                </nav>
              </DrawerContent>
            </Drawer>
          </div>
        </div>
      </header>

      <main id="main-content" className="flex-1">
        {children ?? <Outlet />}
      </main>

      <footer className="border-t border-surface-border bg-navy-950 text-white">
        <div className="mx-auto grid max-w-7xl gap-8 px-4 py-10 sm:px-6 md:grid-cols-2 lg:grid-cols-5 lg:px-8">
          <div className="space-y-2 lg:col-span-2">
            <p className="text-base font-bold">Friendship</p>
            <p className="max-w-md text-sm text-slate-300">
              Building Strong Connections Through Technology. IT Services &amp; IT Consulting for
              startups, SMEs, and growing enterprises in Pune and across India.
            </p>
          </div>
          <div className="space-y-2">
            <p className="text-xs font-semibold uppercase tracking-wider text-slate-300">
              Capabilities
            </p>
            <ul className="space-y-1.5 text-sm text-slate-200">
              <li>
                <Link to="/services" className="rounded hover:text-brand-cyan">
                  Services
                </Link>
              </li>
              <li>
                <Link to="/it-consulting" className="rounded hover:text-brand-cyan">
                  IT Consulting
                </Link>
              </li>
              <li>
                <Link to="/industries" className="rounded hover:text-brand-cyan">
                  Industries
                </Link>
              </li>
              <li>
                <Link to="/technologies" className="rounded hover:text-brand-cyan">
                  Technologies
                </Link>
              </li>
              <li>
                <Link to="/pricing" className="rounded hover:text-brand-cyan">
                  Pricing &amp; Models
                </Link>
              </li>
            </ul>
          </div>
          <div className="space-y-2">
            <p className="text-xs font-semibold uppercase tracking-wider text-slate-300">
              Work &amp; Company
            </p>
            <ul className="space-y-1.5 text-sm text-slate-200">
              <li>
                <Link to="/about" className="rounded hover:text-brand-cyan">
                  About
                </Link>
              </li>
              <li>
                <Link to="/portfolio" className="rounded hover:text-brand-cyan">
                  Portfolio
                </Link>
              </li>
              <li>
                <Link to="/case-studies" className="rounded hover:text-brand-cyan">
                  Case Studies
                </Link>
              </li>
              <li>
                <Link to="/blog" className="rounded hover:text-brand-cyan">
                  Blog
                </Link>
              </li>
              <li>
                <Link to="/careers" className="rounded hover:text-brand-cyan">
                  Careers
                </Link>
              </li>
              <li>
                <Link to="/contact" className="rounded hover:text-brand-cyan">
                  Contact
                </Link>
              </li>
            </ul>
          </div>
          <div className="space-y-2">
            <p className="text-xs font-semibold uppercase tracking-wider text-slate-300">
              Portals &amp; Legal
            </p>
            <ul className="space-y-1.5 text-sm text-slate-200">
              <li>
                <Link to="/auth/sign-in" className="rounded hover:text-brand-cyan">
                  Portal Sign In
                </Link>
              </li>
              <li>
                <Link to="/faq" className="rounded hover:text-brand-cyan">
                  FAQ
                </Link>
              </li>
              <li>
                <Link to="/privacy" className="rounded hover:text-brand-cyan">
                  Privacy Policy
                </Link>
              </li>
              <li>
                <Link to="/terms" className="rounded hover:text-brand-cyan">
                  Terms of Use
                </Link>
              </li>
            </ul>
          </div>
        </div>
        <div className="border-t border-navy-800 px-4 py-4 text-center text-xs text-slate-300">
          &copy; {new Date().getFullYear()} Friendship. All rights reserved.
        </div>
      </footer>
    </div>
  );
}
