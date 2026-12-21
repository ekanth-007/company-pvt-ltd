import * as React from 'react';
import { Calendar, Download, Eye, FileText, Lock, ShieldCheck } from 'lucide-react';
import { Alert } from '@/components/feedback/Alert';
import { EmptyState } from '@/components/feedback/EmptyState';
import { ErrorState } from '@/components/feedback/ErrorState';
import { useToast } from '@/components/feedback/ToastProvider';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/Card';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/Dialog';
import { LazyFrame } from '@/components/ui/LazyFrame';
import { Skeleton } from '@/components/ui/Skeleton';
import {
  CONTRACT_STATUS_LABELS,
  CONTRACT_STATUS_VARIANTS,
  PAYMENT_STATUS_LABELS,
  PAYMENT_STATUS_VARIANTS,
} from '@/features/clients/schemas/clientSchemas';
import { openAuthenticatedDownload } from '@/services/api/download';
import { requestContractDownload } from '@/features/clients/services/clientsService';
import { formatCurrencyDisplay, formatDate } from '@/lib/utils/formatters';

function MetadataRow({ label, value }) {
  return (
    <div className="space-y-0.5 rounded-md border border-surface-border bg-surface-canvas/50 px-3 py-2">
      <dt className="text-xs font-medium text-ink-muted">{label}</dt>
      <dd className="text-sm font-medium text-navy-950">{value || '—'}</dd>
    </div>
  );
}

/**
 * Accessible contract metadata panel and backend-capability-gated document viewer dialog.
 */
export function ContractMetadataViewer({ contract, isLoading = false, error = null, onRetry }) {
  const { toast } = useToast();
  const [viewerOpen, setViewerOpen] = React.useState(false);
  const [downloading, setDownloading] = React.useState(false);

  if (isLoading) {
    return (
      <Card aria-busy="true" aria-label="Loading contract metadata">
        <CardHeader>
          <Skeleton className="h-6 w-56" />
          <Skeleton className="h-4 w-80" />
        </CardHeader>
        <CardContent className="space-y-3">
          <Skeleton className="h-20 w-full" />
          <Skeleton className="h-24 w-full" />
        </CardContent>
      </Card>
    );
  }

  if (error) {
    return (
      <ErrorState
        title={
          error?.code === 'API_CONTRACT_PENDING'
            ? 'Contracts API Contract Pending'
            : 'Unable to load contract metadata'
        }
        description={error?.message}
        onRetry={onRetry}
      />
    );
  }

  if (!contract) {
    return (
      <EmptyState
        icon={FileText}
        title="No contract selected"
        description="Select a contract from the list to inspect its metadata and authorized document."
      />
    );
  }

  const capabilities = contract.capabilities || {};
  const canPreview = Boolean(capabilities.canPreview);
  const canDownload = Boolean(capabilities.canDownload);
  const documentMeta = contract.document || {};
  const currency = contract.currency || 'INR';

  const statusLabel = CONTRACT_STATUS_LABELS[contract.status] || contract.status || 'Unknown';
  const statusVariant = CONTRACT_STATUS_VARIANTS[contract.status] || 'neutral';
  const paymentLabel =
    PAYMENT_STATUS_LABELS[contract.paymentStatus] || contract.paymentStatus || 'Unspecified';
  const paymentVariant = PAYMENT_STATUS_VARIANTS[contract.paymentStatus] || 'neutral';

  const handleDownload = async () => {
    if (!canDownload) return;
    setDownloading(true);
    try {
      const result = await requestContractDownload(contract);
      if (result.url) {
        await openAuthenticatedDownload(result.url, result.fileName);
      }
      toast({
        title: 'Document download ready',
        description: result.simulatedMessage || `Prepared ${result.fileName} for download.`,
        variant: 'success',
      });
    } catch (err) {
      toast({
        title: 'Download blocked',
        description: err?.message || 'Unable to download contract document.',
        variant: 'error',
      });
    } finally {
      setDownloading(false);
    }
  };

  return (
    <Card>
      <CardHeader className="gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div className="space-y-1.5">
          <div className="flex flex-wrap items-center gap-2">
            <Badge variant="neutral">{contract.contractNumber || contract.id}</Badge>
            <Badge variant={statusVariant}>{statusLabel}</Badge>
            <Badge variant={paymentVariant}>Payment: {paymentLabel}</Badge>
          </div>
          <CardTitle className="text-base">{contract.title}</CardTitle>
          <CardDescription>
            {contract.contractType || 'Service Agreement'} · Renewal:{' '}
            {contract.renewalPolicy || 'Not specified'}
          </CardDescription>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Button
            type="button"
            variant="outline"
            size="sm"
            disabled={!canPreview}
            onClick={() => setViewerOpen(true)}
          >
            <Eye className="h-4 w-4" aria-hidden="true" />
            <span>Preview Document</span>
          </Button>
          <Button
            type="button"
            variant="primary"
            size="sm"
            disabled={!canDownload || downloading}
            onClick={handleDownload}
          >
            <Download className="h-4 w-4" aria-hidden="true" />
            <span>{downloading ? 'Preparing...' : 'Download Document'}</span>
          </Button>
        </div>
      </CardHeader>

      <CardContent className="space-y-5">
        {!canPreview || !canDownload ? (
          <Alert variant="warning" title="Backend Document Access Policy">
            <p className="flex items-center gap-1.5">
              <Lock className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              <span>
                {!canPreview && !canDownload
                  ? 'Preview and download are disabled because backend authorization has not granted document access for this role.'
                  : 'Download is disabled by backend authorization policy. Preview metadata remains available.'}
              </span>
            </p>
          </Alert>
        ) : null}

        <section aria-labelledby="contract-dates-heading" className="space-y-2">
          <h4
            id="contract-dates-heading"
            className="flex items-center gap-1.5 text-xs font-semibold font-mono text-ink-muted"
          >
            <Calendar className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Contract Dates &amp; Server-Returned Financials</span>
          </h4>
          <dl className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            <MetadataRow label="Effective Date" value={formatDate(contract.effectiveDate)} />
            <MetadataRow label="Expiry Date" value={formatDate(contract.expiryDate)} />
            <MetadataRow label="Signed Date" value={formatDate(contract.signedDate)} />
            <MetadataRow
              label="Contract Value (Server)"
              value={formatCurrencyDisplay(contract.contractValue, currency)}
            />
            <MetadataRow
              label="Billed Total (Server)"
              value={formatCurrencyDisplay(contract.billedTotal, currency)}
            />
            <MetadataRow
              label="Outstanding Balance (Server)"
              value={formatCurrencyDisplay(contract.outstandingBalance, currency)}
            />
          </dl>
        </section>

        <section aria-labelledby="contract-file-heading" className="space-y-2">
          <h4
            id="contract-file-heading"
            className="flex items-center gap-1.5 text-xs font-semibold font-mono text-ink-muted"
          >
            <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Document File Metadata</span>
          </h4>
          <dl className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            <MetadataRow label="File Name" value={documentMeta.fileName} />
            <MetadataRow label="MIME Type / Format" value={documentMeta.mimeType} />
            <MetadataRow label="File Size" value={documentMeta.fileSizeLabel} />
            <MetadataRow label="Document Version" value={documentMeta.version} />
            <MetadataRow label="Uploaded By" value={documentMeta.uploadedBy} />
            <MetadataRow label="Uploaded At" value={formatDate(documentMeta.uploadedAt)} />
            <MetadataRow label="Checksum (SHA-256)" value={documentMeta.checksumSha256} />
            <MetadataRow label="Access Policy" value={documentMeta.accessScope} />
          </dl>
        </section>
      </CardContent>

      <Dialog open={viewerOpen} onOpenChange={setViewerOpen}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle>{documentMeta.fileName || contract.title}</DialogTitle>
            <DialogDescription>
              {contract.contractNumber || contract.id} · Effective{' '}
              {formatDate(contract.effectiveDate)} to {formatDate(contract.expiryDate)}
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4">
            <div className="flex flex-wrap items-center gap-2">
              <Badge variant={statusVariant}>{statusLabel}</Badge>
              {documentMeta.version ? (
                <Badge variant="neutral">{documentMeta.version}</Badge>
              ) : null}
              {documentMeta.fileSizeLabel ? (
                <Badge variant="neutral">{documentMeta.fileSizeLabel}</Badge>
              ) : null}
              {documentMeta.accessScope ? (
                <Badge variant="info">{documentMeta.accessScope}</Badge>
              ) : null}
            </div>

            {documentMeta.previewUrl ? (
              <LazyFrame
                type="iframe"
                src={documentMeta.previewUrl}
                title={`Preview of ${documentMeta.fileName || contract.title}`}
                aspectRatio="auto"
                eager
                className="h-72 w-full rounded-md"
              />
            ) : (
              <div
                role="region"
                aria-label="Contract document preview"
                className="space-y-2 rounded-none border border-surface-border bg-surface-canvas p-4 text-sm text-ink-primary"
              >
                <p className="font-semibold text-navy-950">Document Summary Preview</p>
                <p className="leading-relaxed text-ink-muted">
                  {documentMeta.previewContentSummary ||
                    'Authorized metadata preview is active. Attach a backend preview URL to render full document frames.'}
                </p>
              </div>
            )}

            {!canDownload ? (
              <Alert variant="warning" title="Download Restricted">
                <p>This document is view-only for your current backend authorization scope.</p>
              </Alert>
            ) : null}
          </div>

          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => setViewerOpen(false)}>
              Close Viewer
            </Button>
            <Button
              type="button"
              variant="primary"
              disabled={!canDownload || downloading}
              onClick={handleDownload}
            >
              <Download className="h-4 w-4" aria-hidden="true" />
              <span>{downloading ? 'Preparing...' : 'Download Document'}</span>
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </Card>
  );
}
