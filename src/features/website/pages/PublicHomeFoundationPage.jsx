import { Link } from 'react-router-dom';
import { ArrowRight, Layers, ShieldCheck, Sparkles } from 'lucide-react';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/Card';

/**
 * Phase 1 foundation landing page inside PublicLayout.
 * Full public corporate website pages are delivered in Phase 2.
 */
export function PublicHomeFoundationPage() {
  return (
    <div className="space-y-12 py-12 sm:py-16">
      <section className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="rounded-xl bg-gradient-to-br from-navy-950 via-navy-800 to-brand-blue p-8 text-white shadow-elevated sm:p-12">
          <Badge
            variant="accent"
            icon={Sparkles}
            className="mb-4 bg-white/15 text-white border-white/25"
          >
            Building Strong Connections Through Technology
          </Badge>
          <h1 className="max-w-3xl text-3xl font-bold tracking-tight sm:text-4xl lg:text-5xl">
            Friendship — IT Services &amp; IT Consulting Platform
          </h1>
          <p className="mt-4 max-w-2xl text-base leading-relaxed text-slate-200">
            Frontend foundation and design system for Friendship&apos;s public corporate website and
            connected Admin, Employee, and Client portals.
          </p>
          <div className="mt-8 flex flex-wrap gap-3">
            <Button asChild variant="teal" size="lg">
              <Link to="/auth/sign-in">
                <span>Portal Access</span>
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
            </Button>
            <Button
              asChild
              variant="outline"
              size="lg"
              className="border-white/30 bg-white/10 text-white hover:bg-white/20"
            >
              <Link to="/admin">Preview Admin Shell</Link>
            </Button>
          </div>
        </div>
      </section>

      <section
        aria-labelledby="foundation-surfaces-heading"
        className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8"
      >
        <div className="mb-6">
          <h2 id="foundation-surfaces-heading" className="type-section-heading">
            Platform Surfaces
          </h2>
          <p className="mt-1 text-sm text-ink-muted">
            Phase 1 establishes the design tokens, accessible UI primitives, routing, and four
            layout shells.
          </p>
        </div>

        <div className="grid gap-6 md:grid-cols-3">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Layers className="h-5 w-5 text-brand-blue" aria-hidden="true" />
                <span>Admin Portal Shell</span>
              </CardTitle>
              <CardDescription>
                Internal business operations shell for CRM, sales, projects, billing, and reports.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <Button asChild variant="outline" size="sm">
                <Link to="/admin">Open Admin Shell</Link>
              </Button>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Layers className="h-5 w-5 text-brand-cyan" aria-hidden="true" />
                <span>Employee Portal Shell</span>
              </CardTitle>
              <CardDescription>
                Delivery workspace shell for assigned projects, tasks, team directory, and
                documents.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <Button asChild variant="outline" size="sm">
                <Link to="/employee">Open Employee Shell</Link>
              </Button>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <ShieldCheck className="h-5 w-5 text-brand-teal" aria-hidden="true" />
                <span>Client Portal Shell</span>
              </CardTitle>
              <CardDescription>
                Client-visible workspace shell strictly separated from internal notes and private
                records.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <Button asChild variant="outline" size="sm">
                <Link to="/client">Open Client Shell</Link>
              </Button>
            </CardContent>
          </Card>
        </div>
      </section>
    </div>
  );
}
