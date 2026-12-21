import { formatDate } from '@/lib/utils/formatters';

/**
 * Phase 6 Project Delivery, Milestones & Documents UI vocabulary,
 * visibility boundary metadata, and consistent date formatting helpers.
 *
 * Suggested UI statuses from docs/PHASES.md. Confirm exact enum values
 * against the Spring Boot backend OpenAPI contract when available.
 */

export const PROJECT_ENUM_CONFIRMATION_NOTE =
  'Suggested Phase 6 UI project/milestone vocabulary (docs/PHASES.md). Confirm exact backend enum values once the OpenAPI contract is finalized.';

export const PROJECT_STATUSES = Object.freeze([
  'PLANNING',
  'ACTIVE',
  'ON_HOLD',
  'COMPLETED',
  'CLOSED',
  'CANCELLED',
]);

export const PROJECT_STATUS_META = Object.freeze({
  PLANNING: {
    value: 'PLANNING',
    label: 'Planning',
    variant: 'info',
    description: 'Scope, architecture, and delivery milestones are being finalized.',
  },
  ACTIVE: {
    value: 'ACTIVE',
    label: 'Active',
    variant: 'success',
    description: 'Delivery sprints and milestone execution are currently underway.',
  },
  ON_HOLD: {
    value: 'ON_HOLD',
    label: 'On Hold',
    variant: 'warning',
    description: 'Temporarily paused pending client feedback or external dependency.',
  },
  COMPLETED: {
    value: 'COMPLETED',
    label: 'Completed',
    variant: 'accent',
    description: 'Planned deliverables are complete and awaiting final sign-off or closure.',
  },
  CLOSED: {
    value: 'CLOSED',
    label: 'Closed',
    variant: 'neutral',
    description: 'Project handover, documentation, and billing closure completed.',
  },
  CANCELLED: {
    value: 'CANCELLED',
    label: 'Cancelled',
    variant: 'danger',
    description: 'Engagement terminated before scheduled completion.',
  },
});

export const MILESTONE_STATUSES = Object.freeze([
  'PLANNED',
  'IN_PROGRESS',
  'AT_RISK',
  'COMPLETED',
  'BLOCKED',
]);

export const MILESTONE_STATUS_META = Object.freeze({
  PLANNED: {
    value: 'PLANNED',
    label: 'Planned',
    variant: 'neutral',
    description: 'Scheduled for an upcoming delivery phase.',
  },
  IN_PROGRESS: {
    value: 'IN_PROGRESS',
    label: 'In Progress',
    variant: 'info',
    description: 'Actively being executed by the delivery team.',
  },
  AT_RISK: {
    value: 'AT_RISK',
    label: 'At Risk',
    variant: 'warning',
    description: 'Schedule or dependency risk requires attention.',
  },
  COMPLETED: {
    value: 'COMPLETED',
    label: 'Completed',
    variant: 'success',
    description: 'Milestone criteria fulfilled and verified.',
  },
  BLOCKED: {
    value: 'BLOCKED',
    label: 'Blocked',
    variant: 'danger',
    description: 'Blocked by unresolved dependency or external approval.',
  },
});

export const VISIBILITY_SCOPES = Object.freeze(['CLIENT_VISIBLE', 'INTERNAL_ONLY']);

export const VISIBILITY_SCOPE_META = Object.freeze({
  CLIENT_VISIBLE: {
    value: 'CLIENT_VISIBLE',
    label: 'Client-Visible',
    badgeVariant: 'success',
    alertVariant: 'info',
    description: 'Authorized for client portal visibility when permitted by backend scope.',
  },
  INTERNAL_ONLY: {
    value: 'INTERNAL_ONLY',
    label: 'Internal Only',
    badgeVariant: 'internal',
    alertVariant: 'warning',
    description: 'Restricted to internal Friendship staff. Never exposed in client portal views.',
  },
});

export const DOCUMENT_CATEGORIES = Object.freeze([
  'DELIVERABLE',
  'ARCHITECTURE',
  'SOW_CONTRACT',
  'TEST_REPORT',
  'MEETING_NOTES',
  'INTERNAL_RUNBOOK',
]);

export const DOCUMENT_CATEGORY_LABELS = Object.freeze({
  DELIVERABLE: 'Deliverable',
  ARCHITECTURE: 'Architecture & Design',
  SOW_CONTRACT: 'SOW & Contract',
  TEST_REPORT: 'QA & Test Report',
  MEETING_NOTES: 'Meeting Notes',
  INTERNAL_RUNBOOK: 'Internal Runbook',
});

export function getProjectStatusMeta(status) {
  const key = String(status || '')
    .trim()
    .toUpperCase();
  return (
    PROJECT_STATUS_META[key] || {
      value: key || 'UNKNOWN',
      label: key || 'Unknown',
      variant: 'neutral',
      description: 'Status returned by backend.',
    }
  );
}

export function getMilestoneStatusMeta(status) {
  const key = String(status || '')
    .trim()
    .toUpperCase();
  return (
    MILESTONE_STATUS_META[key] || {
      value: key || 'PLANNED',
      label: key || 'Planned',
      variant: 'neutral',
      description: 'Milestone status returned by backend.',
    }
  );
}

export function getVisibilityScopeMeta(scope) {
  const key = String(scope || '')
    .trim()
    .toUpperCase();
  return (
    VISIBILITY_SCOPE_META[key] || {
      value: 'INTERNAL_ONLY',
      label: 'Internal Only',
      badgeVariant: 'internal',
      alertVariant: 'warning',
      description: 'Restricted to internal staff by default when visibility is unspecified.',
    }
  );
}

export function getDocumentCategoryLabel(category) {
  const key = String(category || '')
    .trim()
    .toUpperCase();
  return DOCUMENT_CATEGORY_LABELS[key] || category || 'Document';
}

/**
 * Consistent date formatting helpers for Phase 6 projects, milestones, and documents.
 */
export function formatProjectDate(value) {
  return formatDate(value, { dateStyle: 'medium' });
}

export function formatProjectDateTime(value) {
  return formatDate(value, { dateStyle: 'medium', timeStyle: 'short' });
}

export function formatProjectDateRange(startDate, targetEndDate) {
  if (!startDate && !targetEndDate) return 'Schedule TBD';
  return `${formatProjectDate(startDate)} — ${formatProjectDate(targetEndDate)}`;
}

export function formatProjectCurrency(amount, currency = 'INR') {
  if (amount === null || amount === undefined || amount === '') return '—';
  const numeric = Number(amount);
  if (!Number.isFinite(numeric)) return '—';
  const safeCurrency = String(currency || 'INR').trim().toUpperCase() || 'INR';
  try {
    return new Intl.NumberFormat('en-IN', {
      style: 'currency',
      currency: safeCurrency,
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    }).format(numeric);
  } catch {
    return `${safeCurrency} ${numeric.toFixed(2)}`;
  }
}
