import * as React from 'react';
import { AlertTriangle, RotateCcw } from 'lucide-react';
import { Button } from '@/components/ui/Button';

/**
 * Top-level and section-level React ErrorBoundary.
 */
export class ErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, error: null };
    this.handleReset = this.handleReset.bind(this);
  }

  static getDerivedStateFromError(error) {
    return { hasError: true, error };
  }

  componentDidCatch(error, info) {
    if (typeof this.props.onError === 'function') {
      this.props.onError(error, info);
    }
  }

  handleReset() {
    this.setState({ hasError: false, error: null });
    this.props.onReset?.();
  }

  render() {
    if (this.state.hasError) {
      if (typeof this.props.fallback === 'function') {
        return this.props.fallback({
          error: this.state.error,
          reset: this.handleReset,
        });
      }

      return (
        <div
          role="alert"
          className="mx-auto my-12 flex max-w-lg flex-col items-center rounded-none border border-surface-border border-t-2 border-t-red-600 bg-surface-white p-8 text-center"
        >
          <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-none border border-red-300 bg-red-50 text-red-700">
            <AlertTriangle className="h-6 w-6" aria-hidden="true" />
          </div>
          <h1 className="text-xl font-semibold text-navy-950">Unexpected interface error</h1>
          <p className="mt-2 text-sm text-ink-muted">
            Something went wrong while rendering this view. You can reset the view or reload the
            page.
          </p>
          <div className="mt-6 flex flex-wrap justify-center gap-3">
            <Button variant="primary" onClick={this.handleReset}>
              <RotateCcw className="h-4 w-4" aria-hidden="true" />
              <span>Reset view</span>
            </Button>
            <Button variant="outline" onClick={() => window.location.assign('/')}>
              Return home
            </Button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
