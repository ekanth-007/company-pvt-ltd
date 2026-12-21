import * as React from 'react';
import { Download, Paperclip, Upload } from 'lucide-react';
import { useToast } from '@/components/feedback/ToastProvider';
import { Button } from '@/components/ui/Button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/Dialog';
import { Input } from '@/components/ui/Input';
import { financeService } from '@/features/finance/services/financeService';
import { formatDateTime } from '@/lib/utils/formatters';

export function FinanceAttachmentsDialog({ open, onOpenChange, entityType, entityId, title }) {
  const toast = useToast();
  const [items, setItems] = React.useState([]);
  const [loading, setLoading] = React.useState(false);
  const [uploading, setUploading] = React.useState(false);
  const fileRef = React.useRef(null);

  const load = React.useCallback(async () => {
    if (!open || !entityType || !entityId) return;
    setLoading(true);
    try {
      const list = await financeService.listAttachments(entityType, entityId);
      setItems(Array.isArray(list) ? list : []);
    } catch (err) {
      toast.error({
        title: 'Unable to load attachments',
        description: err?.message || 'Unexpected error while loading proofs.',
      });
    } finally {
      setLoading(false);
    }
  }, [open, entityType, entityId, toast]);

  React.useEffect(() => {
    load();
  }, [load]);

  const handleUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    try {
      await financeService.uploadAttachment(entityType, entityId, file);
      toast.success({ title: 'Proof uploaded', description: `${file.name} attached cleanly.` });
      await load();
    } catch (err) {
      toast.error({
        title: 'Upload rejected',
        description: err?.message || 'Allowed types: PDF, PNG, JPG, WEBP, CSV, XLSX (max 10MB).',
      });
    } finally {
      setUploading(false);
      if (fileRef.current) fileRef.current.value = '';
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-lg">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Paperclip className="h-4 w-4 text-brand-blue" aria-hidden="true" />
            <span>Receipts & Financial Proof</span>
          </DialogTitle>
          <DialogDescription>
            {title || `${entityType} #${entityId}`} — Upload PDF, PNG, JPG, CSV, or XLSX up to 10 MB.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4">
          <div className="flex items-center gap-2">
            <Input
              ref={fileRef}
              type="file"
              accept=".pdf,.png,.jpg,.jpeg,.webp,.csv,.xlsx"
              onChange={handleUpload}
              disabled={uploading}
            />
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={uploading}
              onClick={() => fileRef.current?.click()}
            >
              <Upload className="h-4 w-4" aria-hidden="true" />
              <span>{uploading ? 'Uploading...' : 'Select File'}</span>
            </Button>
          </div>

          <div className="max-h-60 space-y-2 overflow-y-auto rounded-lg border border-surface-border bg-surface-canvas p-3">
            {loading ? (
              <p className="text-xs text-ink-muted">Loading uploaded files...</p>
            ) : items.length === 0 ? (
              <p className="text-xs text-ink-muted">No financial proof documents uploaded yet.</p>
            ) : (
              items.map((att) => (
                <div
                  key={att.id}
                  className="flex items-center justify-between gap-2 rounded-md border border-surface-border bg-surface-white px-3 py-2 text-xs"
                >
                  <div className="min-w-0">
                    <p className="truncate font-medium text-navy-950">{att.fileName}</p>
                    <p className="text-ink-muted">
                      {Math.max(1, Math.round((att.fileSize || 0) / 1024))} KB • {formatDateTime(att.createdAt)}
                    </p>
                  </div>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => financeService.downloadAttachment(att.id, att.fileName)}
                  >
                    <Download className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Download</span>
                  </Button>
                </div>
              ))
            )}
          </div>
        </div>

        <DialogFooter>
          <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
            Close
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
