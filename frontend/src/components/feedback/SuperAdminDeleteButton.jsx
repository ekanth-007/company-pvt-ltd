import * as React from 'react';
import { Loader2, Trash2 } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/Dialog';
import { useIsSuperAdmin } from '@/features/auth/hooks/useAuth';
import { useOptionalToast } from '@/components/feedback/ToastProvider';

/**
 * Reusable Super Admin delete trigger + confirmation dialog.
 * Hidden automatically for all non-SUPER_ADMIN roles; backend enforces `@PreAuthorize("hasAuthority('*')")`.
 */
export function SuperAdminDeleteButton({
  entityLabel = 'record',
  itemName = '',
  onConfirm,
  isPending = false,
  disabled = false,
  disabledTitle = '',
  compact = true,
  buttonLabel = 'Delete',
  warningText = '',
  onDeleted,
}) {
  const isSuperAdmin = useIsSuperAdmin();
  const toastContext = useOptionalToast();
  const [open, setOpen] = React.useState(false);
  const [submitting, setSubmitting] = React.useState(false);
  const [errorMessage, setErrorMessage] = React.useState('');

  if (!isSuperAdmin) {
    return null;
  }

  const busy = isPending || submitting;
  const displayTarget = itemName ? `"${itemName}"` : `this ${entityLabel}`;

  async function handleConfirm(event) {
    event?.stopPropagation?.();
    if (typeof onConfirm !== 'function' || busy) return;

    setSubmitting(true);
    setErrorMessage('');
    try {
      await onConfirm();
      setOpen(false);
      toastContext?.toast?.({
        variant: 'success',
        title: `${entityLabel.charAt(0).toUpperCase()}${entityLabel.slice(1)} deleted`,
        description: `${itemName || entityLabel} has been removed.`,
      });
      if (typeof onDeleted === 'function') {
        onDeleted();
      }
    } catch (error) {
      const msg =
        error?.message || `Unable to delete ${entityLabel}. Check permissions or linked records.`;
      setErrorMessage(msg);
      toastContext?.toast?.({
        variant: 'error',
        title: `Could not delete ${entityLabel}`,
        description: msg,
      });
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <>
      <Button
        type="button"
        variant="outline"
        size={compact ? 'sm' : 'md'}
        disabled={disabled || busy}
        title={disabled && disabledTitle ? disabledTitle : `Delete ${entityLabel}`}
        aria-label={`Delete ${itemName || entityLabel}`}
        onClick={(event) => {
          event.stopPropagation();
          setErrorMessage('');
          setOpen(true);
        }}
        className="border-red-200 text-red-700 hover:border-red-300 hover:bg-red-50 hover:text-red-800"
      >
        {busy ? (
          <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
        ) : (
          <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
        )}
        <span>{buttonLabel}</span>
      </Button>

      <Dialog open={open} onOpenChange={(next) => !busy && setOpen(next)}>
        <DialogContent
          className="max-w-md"
          closeLabel="Cancel delete"
          onClick={(event) => event.stopPropagation()}
        >
          <DialogHeader>
            <DialogTitle>Delete {entityLabel}</DialogTitle>
            <DialogDescription>
              Are you sure you want to delete {displayTarget}?{' '}
              {warningText ||
                'This Super Admin action permanently deletes the record from the database and logs an audit entry.'}
            </DialogDescription>
          </DialogHeader>

          {errorMessage ? (
            <div
              role="alert"
              className="rounded-md border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-800"
            >
              {errorMessage}
            </div>
          ) : null}

          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              disabled={busy}
              onClick={() => setOpen(false)}
            >
              Cancel
            </Button>
            <Button
              type="button"
              variant="danger"
              disabled={busy}
              onClick={handleConfirm}
            >
              {busy ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                  <span>Deleting...</span>
                </>
              ) : (
                <>
                  <Trash2 className="h-4 w-4" aria-hidden="true" />
                  <span>Confirm Delete</span>
                </>
              )}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}
