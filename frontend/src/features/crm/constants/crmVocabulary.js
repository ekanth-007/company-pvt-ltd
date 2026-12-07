/**
 * Phase 4 CRM Core UI status vocabulary, priority levels, activity types,
 * and accessible Badge variant mappings.
 *
 * Note: Suggested UI statuses from docs/PHASES.md. Confirm exact enum values
 * against the Spring Boot backend OpenAPI contract when available.
 */

export const CRM_ENUM_CONFIRMATION_NOTE =
  'Suggested Phase 4 UI status vocabulary (docs/PHASES.md). Confirm exact backend enum values once the OpenAPI contract is finalized.';

export const ENQUIRY_LEAD_STATUSES = Object.freeze([
  'NEW',
  'ASSIGNED',
  'CONTACTED',
  'QUALIFIED',
  'UNQUALIFIED',
  'NURTURING',
  'CONVERTED',
  'LOST',
]);

export const ENQUIRY_LEAD_STATUS_META = Object.freeze({
  NEW: {
    value: 'NEW',
    label: 'New',
    variant: 'info',
    description: 'Newly captured record awaiting initial triage.',
  },
  ASSIGNED: {
    value: 'ASSIGNED',
    label: 'Assigned',
    variant: 'accent',
    description: 'Assigned to a sales owner for follow-up.',
  },
  CONTACTED: {
    value: 'CONTACTED',
    label: 'Contacted',
    variant: 'info',
    description: 'Initial outreach has been initiated.',
  },
  QUALIFIED: {
    value: 'QUALIFIED',
    label: 'Qualified',
    variant: 'success',
    description: 'Confirmed scope, need, and engagement fit.',
  },
  UNQUALIFIED: {
    value: 'UNQUALIFIED',
    label: 'Unqualified',
    variant: 'neutral',
    description: 'Does not match target service scope or criteria.',
  },
  NURTURING: {
    value: 'NURTURING',
    label: 'Nurturing',
    variant: 'warning',
    description: 'Future fit; kept warm for scheduled follow-up.',
  },
  CONVERTED: {
    value: 'CONVERTED',
    label: 'Converted',
    variant: 'success',
    description: 'Converted into a downstream CRM record.',
  },
  LOST: {
    value: 'LOST',
    label: 'Lost',
    variant: 'danger',
    description: 'Closed without progressing further.',
  },
});

export const OPPORTUNITY_STATUSES = Object.freeze([
  'NEW',
  'CONTACTED',
  'DISCOVERY',
  'QUALIFIED',
  'PROPOSAL',
  'NEGOTIATION',
  'WON',
  'LOST',
]);

export const OPPORTUNITY_STATUS_META = Object.freeze({
  NEW: { value: 'NEW', label: 'New', variant: 'info' },
  CONTACTED: { value: 'CONTACTED', label: 'Contacted', variant: 'info' },
  DISCOVERY: { value: 'DISCOVERY', label: 'Discovery', variant: 'accent' },
  QUALIFIED: { value: 'QUALIFIED', label: 'Qualified', variant: 'accent' },
  PROPOSAL: { value: 'PROPOSAL', label: 'Proposal', variant: 'warning' },
  NEGOTIATION: { value: 'NEGOTIATION', label: 'Negotiation', variant: 'warning' },
  WON: { value: 'WON', label: 'Won', variant: 'success' },
  LOST: { value: 'LOST', label: 'Lost', variant: 'danger' },
});

export const ACTIVITY_TYPES = Object.freeze([
  'CALL',
  'EMAIL',
  'MEETING',
  'WHATSAPP',
  'TASK',
  'NOTE',
]);

export const ACTIVITY_TYPE_META = Object.freeze({
  CALL: { value: 'CALL', label: 'Call', variant: 'info' },
  EMAIL: { value: 'EMAIL', label: 'Email', variant: 'accent' },
  MEETING: { value: 'MEETING', label: 'Meeting', variant: 'success' },
  WHATSAPP: { value: 'WHATSAPP', label: 'WhatsApp', variant: 'success' },
  TASK: { value: 'TASK', label: 'Task', variant: 'warning' },
  NOTE: { value: 'NOTE', label: 'Note', variant: 'neutral' },
});

export const CRM_PRIORITY_LEVELS = Object.freeze(['LOW', 'MEDIUM', 'HIGH', 'URGENT']);

export const CRM_PRIORITY_META = Object.freeze({
  LOW: { value: 'LOW', label: 'Low', variant: 'neutral' },
  MEDIUM: { value: 'MEDIUM', label: 'Medium', variant: 'info' },
  HIGH: { value: 'HIGH', label: 'High', variant: 'warning' },
  URGENT: { value: 'URGENT', label: 'Urgent', variant: 'danger' },
});

export const CRM_ENTITY_TYPES = Object.freeze([
  'ENQUIRY',
  'LEAD',
  'CONTACT',
  'ORGANIZATION',
  'OPPORTUNITY',
]);

export const CRM_ENTITY_LABELS = Object.freeze({
  ENQUIRY: 'Enquiry',
  LEAD: 'Lead',
  CONTACT: 'Contact',
  ORGANIZATION: 'Organization',
  OPPORTUNITY: 'Opportunity',
});

export const CRM_SUB_NAV_ITEMS = Object.freeze([
  { id: 'overview', label: 'Overview', to: '/admin/crm', end: true },
  { id: 'enquiries', label: 'Enquiries', to: '/admin/enquiries', end: false },
  { id: 'leads', label: 'Leads', to: '/admin/crm/leads', end: false },
  { id: 'contacts', label: 'Contacts', to: '/admin/crm/contacts', end: false },
  { id: 'organizations', label: 'Organizations', to: '/admin/crm/organizations', end: false },
  { id: 'opportunities', label: 'Opportunities', to: '/admin/opportunities', end: false },
  { id: 'activities', label: 'Activities', to: '/admin/crm/activities', end: false },
]);

export function getStatusMeta(kind, value) {
  const key = String(value || '')
    .trim()
    .toUpperCase();

  switch (kind) {
    case 'enquiry':
    case 'lead':
      return (
        ENQUIRY_LEAD_STATUS_META[key] || {
          value: key || 'UNKNOWN',
          label: key || 'Unknown',
          variant: 'neutral',
        }
      );
    case 'opportunity':
      return (
        OPPORTUNITY_STATUS_META[key] || {
          value: key || 'UNKNOWN',
          label: key || 'Unknown',
          variant: 'neutral',
        }
      );
    case 'priority':
      return (
        CRM_PRIORITY_META[key] || {
          value: key || 'MEDIUM',
          label: key || 'Medium',
          variant: 'neutral',
        }
      );
    case 'activity':
      return (
        ACTIVITY_TYPE_META[key] || {
          value: key || 'NOTE',
          label: key || 'Note',
          variant: 'neutral',
        }
      );
    default:
      return {
        value: key || 'UNKNOWN',
        label: key || 'Unknown',
        variant: 'neutral',
      };
  }
}
