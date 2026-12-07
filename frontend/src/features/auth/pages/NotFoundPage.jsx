import * as React from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, FileQuestion } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { Card, CardContent, CardDescription, CardHeader } from '@/components/ui/Card';
import { useBlueprintReveal } from '@/hooks/useBlueprintReveal';

export function NotFoundPage() {
  const rootRef = React.useRef(null);
  useBlueprintReveal(rootRef, { hero: true, staggerSelector: '.bp-reveal', staggerMs: 55 });

  return (
    <div
      ref={rootRef}
      className="home-blueprint home-blueprint__hero flex items-center justify-center px-4 py-16"
    >
      <div className="w-full max-w-xl">
        <div className="mb-3 flex items-center justify-between gap-2 text-xs text-[color:var(--bp-ink-light-muted)]">
          <span className="home-blueprint__num">Status Sheet // Route Missing</span>
          <span className="home-blueprint__num">ERR-404</span>
        </div>
        <div className="home-blueprint__dim-rule bp-hero-rule mb-4" aria-hidden="true" />

        <Card className="w-full rounded-none border-2 border-navy-950/20 bg-[color:var(--bp-whiteprint)] text-center shadow-elevated bp-reveal">
          <CardHeader className="items-center border-b border-navy-950/15 pb-5">
            <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-none border-2 border-navy-950/20 bg-surface-white text-brand-blue bp-reveal">
              <FileQuestion className="h-6 w-6" aria-hidden="true" />
            </div>
            <p className="home-blueprint__num text-lg font-semibold text-brand-blue bp-reveal">404</p>
            <h1 className="font-[family-name:var(--bp-font-display)] text-2xl font-semibold tracking-tight text-navy-950 sm:text-3xl bp-reveal">
              Page not found
            </h1>
            <CardDescription className="bp-reveal">
              The page you requested does not exist or may have moved.
            </CardDescription>
          </CardHeader>
          <CardContent className="flex flex-wrap justify-center gap-3 pt-5 sm:pt-6 bp-reveal">
            <Button asChild variant="primary">
              <Link to="/">
                <ArrowLeft className="h-4 w-4" aria-hidden="true" />
                <span>Back to Home</span>
              </Link>
            </Button>
            <Button asChild variant="outline">
              <Link to="/contact">Contact Us</Link>
            </Button>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
