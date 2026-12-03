import * as React from 'react';
import { Label } from '@/components/ui/Label';
import { cn } from '@/lib/utils/cn';

/**
 * Accessible form field wrapper providing consistent label, required marker,
 * helper description, and validation error announcements.
 */
export function FormField({ id, label, required = false, hint, error, children, className }) {
  const generatedId = React.useId();
  const fieldId = id || generatedId;
  const hintId = hint ? `${fieldId}-hint` : undefined;
  const errorId = error ? `${fieldId}-error` : undefined;

  const describedBy = [hintId, errorId].filter(Boolean).join(' ') || undefined;

  const enhancedChild = React.isValidElement(children)
    ? React.cloneElement(children, {
        id: children.props.id || fieldId,
        'aria-describedby': children.props['aria-describedby'] || describedBy,
        'aria-invalid': error ? true : children.props['aria-invalid'],
      })
    : children;

  return (
    <div className={cn('space-y-1.5', className)}>
      {label ? (
        <Label htmlFor={fieldId} className="inline-flex items-center gap-1">
          <span>{label}</span>
          {required ? (
            <span className="text-red-600" aria-hidden="true">
              *
            </span>
          ) : null}
          {required ? <span className="sr-only">(required)</span> : null}
        </Label>
      ) : null}
      {enhancedChild}
      {hint && !error ? (
        <p id={hintId} className="text-xs text-ink-muted">
          {hint}
        </p>
      ) : null}
      {error ? (
        <p id={errorId} role="alert" className="text-xs font-medium text-red-700">
          {error}
        </p>
      ) : null}
    </div>
  );
}
