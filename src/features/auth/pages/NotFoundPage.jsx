import { Link } from 'react-router-dom';
import { ArrowLeft, FileQuestion } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/Card';

export function NotFoundPage() {
  return (
    <div className="mx-auto flex max-w-xl items-center justify-center px-4 py-16">
      <Card className="w-full text-center">
        <CardHeader className="items-center">
          <div className="mb-2 flex h-12 w-12 items-center justify-center rounded-full bg-surface-canvas text-brand-blue">
            <FileQuestion className="h-6 w-6" aria-hidden="true" />
          </div>
          <p className="text-xs font-semibold uppercase tracking-wider text-brand-blue">404</p>
          <CardTitle className="text-2xl">Page not found</CardTitle>
          <CardDescription>
            The page you requested does not exist or may have moved.
          </CardDescription>
        </CardHeader>
        <CardContent className="flex flex-wrap justify-center gap-3">
          <Button asChild variant="primary">
            <Link to="/">
              <ArrowLeft className="h-4 w-4" aria-hidden="true" />
              <span>Back to Home</span>
            </Link>
          </Button>
          <Button asChild variant="outline">
            <Link to="/auth/sign-in">Portal Sign In</Link>
          </Button>
        </CardContent>
      </Card>
    </div>
  );
}
