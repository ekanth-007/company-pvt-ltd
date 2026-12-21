import * as React from 'react';
import { Link, NavLink, Outlet, useLocation } from 'react-router-dom';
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
  const { pathname } = useLocation();

  return (
    <div className="flex min-h-screen flex-col bg-surface-canvas text-ink-primary">
      <a href="#main-content" className="skip-link">
        Skip to main content
      </a>

      <header className="bp-navbar-motion sticky top-0 z-30 border-b border-surface-border/80 bg-surface-white/90 shadow-soft backdrop-blur-xl">
        <div className="mx-auto flex h-[4.5rem] max-w-7xl items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
          <Link
            to="/"
            className="group flex items-center gap-2.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-blue"
          >
            <span className="home-blueprint__num flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-brand-blue to-brand-cyan text-sm font-bold text-navy-950 shadow-soft transition-[transform,box-shadow] duration-200 ease-out group-hover:-translate-y-0.5 group-hover:shadow-elevated">
              F
            </span>
            <div className="leading-tight">
              <span className="type-section-heading block text-base font-semibold text-navy-950 transition-colors duration-200 group-hover:text-brand-blue">
                Friendship
              </span>
              <span className="hidden text-xs font-medium text-ink-muted sm:block">
                IT Services &amp; Consulting
              </span>
            </div>
          </Link>

          <nav aria-label="Primary navigation" className="hidden items-center gap-1 xl:flex">
            {PRIMARY_NAV_LINKS.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.end}
                className={({ isActive }) =>
                  cn(
                    'bp-nav-link whitespace-nowrap rounded-lg px-3 py-2 text-sm font-medium focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-blue',
                    isActive
                      ? 'bg-brand-blue/10 text-brand-blue'
                      : 'text-ink-primary hover:bg-surface-canvas/80 hover:text-navy-950'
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
                  className="bp-nav-link group inline-flex items-center gap-1 whitespace-nowrap rounded-lg px-3 py-2 text-sm font-medium text-ink-primary hover:bg-surface-canvas/80 hover:text-navy-950 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-blue"
                >
                  <span>Explore</span>
                  <ChevronDown
                    className="h-3.5 w-3.5 text-ink-muted transition-transform duration-200 ease-out group-data-[state=open]:rotate-180"
                    aria-hidden="true"
                  />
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
            <Button
              asChild
              variant="primary"
              size="md"
              className="hidden whitespace-nowrap md:inline-flex"
            >
              <Link to="/contact">Start an Enquiry</Link>
            </Button>

            <Drawer open={mobileOpen} onOpenChange={setMobileOpen}>
              <DrawerTrigger asChild>
                <IconButton
                  variant="outline"
                  className="xl:hidden"
                  aria-label={mobileOpen ? 'Close navigation menu' : 'Open navigation menu'}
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
                          'bp-mobile-nav-link flex min-h-[44px] items-center rounded-lg px-3 py-2 text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-blue',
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
        <div key={pathname} className="bp-page-transition">
          {children ?? <Outlet />}
        </div>
      </main>

      <footer className="border-t-2 border-navy-800 bg-[color:var(--bp-paper-deep)] text-[color:var(--bp-ink-light)]">
        <div className="mx-auto grid max-w-7xl gap-8 px-4 py-12 sm:px-6 md:grid-cols-2 lg:grid-cols-5 lg:px-8">
          <div className="space-y-2 lg:col-span-2">
            <p className="type-section-heading text-base font-semibold text-[color:var(--bp-ink-light)]">
              Friendship
            </p>
            <p className="max-w-md text-sm text-[color:var(--bp-ink-light-muted)]">
              Building Strong Connections Through Technology. IT Services &amp; IT Consulting for
              startups, SMEs, and growing enterprises in Pune and across India.
            </p>
          </div>
          <div className="space-y-2.5">
            <p className="text-xs font-semibold text-[color:var(--bp-ink-light-muted)]">
              Capabilities
            </p>
            <ul className="space-y-1.5 text-sm text-[color:var(--bp-ink-light)]">
              <li>
                <Link
                  to="/services"
                  className="inline-block rounded transition-[transform,color] duration-200 ease-out hover:translate-x-1 hover:text-brand-cyan"
                >
                  Services
                </Link>
              </li>
              <li>
                <Link
                  to="/it-consulting"
                  className="inline-block rounded transition-[transform,color] duration-200 ease-out hover:translate-x-1 hover:text-brand-cyan"
                >
                  IT Consulting
                </Link>
              </li>
              <li>
                <Link
                  to="/industries"
                  className="inline-block rounded transition-[transform,color] duration-200 ease-out hover:translate-x-1 hover:text-brand-cyan"
                >
                  Industries
                </Link>
              </li>
              <li>
                <Link
                  to="/technologies"
                  className="inline-block rounded transition-[transform,color] duration-200 ease-out hover:translate-x-1 hover:text-brand-cyan"
                >
                  Technologies
                </Link>
              </li>
              <li>
                <Link
                  to="/pricing"
                  className="inline-block rounded transition-[transform,color] duration-200 ease-out hover:translate-x-1 hover:text-brand-cyan"
                >
                  Pricing &amp; Models
                </Link>
              </li>
            </ul>
          </div>
          <div className="space-y-2.5">
            <p className="text-xs font-semibold text-[color:var(--bp-ink-light-muted)]">
              Work &amp; Company
            </p>
            <ul className="space-y-1.5 text-sm text-[color:var(--bp-ink-light)]">
              <li>
                <Link
                  to="/about"
                  className="inline-block rounded transition-[transform,color] duration-200 ease-out hover:translate-x-1 hover:text-brand-cyan"
                >
                  About
                </Link>
              </li>
              <li>
                <Link
                  to="/portfolio"
                  className="inline-block rounded transition-[transform,color] duration-200 ease-out hover:translate-x-1 hover:text-brand-cyan"
                >
                  Portfolio
                </Link>
              </li>
              <li>
                <Link
                  to="/case-studies"
                  className="inline-block rounded transition-[transform,color] duration-200 ease-out hover:translate-x-1 hover:text-brand-cyan"
                >
                  Case Studies
                </Link>
              </li>
              <li>
                <Link
                  to="/blog"
                  className="inline-block rounded transition-[transform,color] duration-200 ease-out hover:translate-x-1 hover:text-brand-cyan"
                >
                  Blog
                </Link>
              </li>
              <li>
                <Link
                  to="/careers"
                  className="inline-block rounded transition-[transform,color] duration-200 ease-out hover:translate-x-1 hover:text-brand-cyan"
                >
                  Careers
                </Link>
              </li>
              <li>
                <Link
                  to="/contact"
                  className="inline-block rounded transition-[transform,color] duration-200 ease-out hover:translate-x-1 hover:text-brand-cyan"
                >
                  Contact
                </Link>
              </li>
            </ul>
          </div>
          <div className="space-y-2.5">
            <p className="text-xs font-semibold text-[color:var(--bp-ink-light-muted)]">
              Resources &amp; Legal
            </p>
            <ul className="space-y-1.5 text-sm text-[color:var(--bp-ink-light)]">
              <li>
                <Link
                  to="/faq"
                  className="inline-block rounded transition-[transform,color] duration-200 ease-out hover:translate-x-1 hover:text-brand-cyan"
                >
                  FAQ
                </Link>
              </li>
              <li>
                <Link
                  to="/privacy"
                  className="inline-block rounded transition-[transform,color] duration-200 ease-out hover:translate-x-1 hover:text-brand-cyan"
                >
                  Privacy Policy
                </Link>
              </li>
              <li>
                <Link
                  to="/terms"
                  className="inline-block rounded transition-[transform,color] duration-200 ease-out hover:translate-x-1 hover:text-brand-cyan"
                >
                  Terms of Use
                </Link>
              </li>
            </ul>
          </div>
        </div>
        <div className="border-t border-navy-800 px-4 py-4 text-center text-xs text-[color:var(--bp-ink-light-muted)]">
          &copy; {new Date().getFullYear()} Friendship. All rights reserved.
        </div>
      </footer>
    </div>
  );
}
