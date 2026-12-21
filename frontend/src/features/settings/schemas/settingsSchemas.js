import { z } from 'zod';
import { ROLES } from '@/lib/constants/roles';

/**
 * All 7 PRD-defined roles in Friendship platform order.
 * Frontend uses role definitions for display only; the Spring Boot backend is authoritative.
 */
export const PRD_ROLE_DEFINITIONS = Object.freeze([
  {
    id: ROLES.SUPER_ADMIN,
    label: 'Super Admin',
    portal: 'Admin Portal',
    description: 'Full platform governance, security policy visibility, and system administration.',
  },
  {
    id: ROLES.ADMIN,
    label: 'Admin',
    portal: 'Admin Portal',
    description: 'Cross-functional operations across CRM, delivery, billing, support, and users.',
  },
  {
    id: ROLES.SALES_MANAGER,
    label: 'Sales Manager',
    portal: 'Admin Portal',
    description: 'CRM pipeline, enquiries, leads, opportunities, quotations, clients, and billing.',
  },
  {
    id: ROLES.PROJECT_MANAGER,
    label: 'Project Manager',
    portal: 'Admin Portal',
    description: 'Delivery projects, milestones, tasks, team coordination, and support triage.',
  },
  {
    id: ROLES.DEVELOPER,
    label: 'Developer',
    portal: 'Admin Portal',
    description: 'Assigned delivery projects, tasks, technical documents, and support engineering.',
  },
  {
    id: ROLES.EMPLOYEE,
    label: 'Employee',
    portal: 'Employee Portal',
    description: 'Assigned projects, personal tasks, team directory, documents, and notifications.',
  },
  {
    id: ROLES.CLIENT,
    label: 'Client',
    portal: 'Client Portal',
    description: 'Client-scoped project progress, deliverables, approvals, invoices, and tickets.',
  },
]);

export const PRD_ROLE_IDS = Object.freeze(PRD_ROLE_DEFINITIONS.map((role) => role.id));

const ROLE_META_MAP = Object.freeze(
  Object.fromEntries(PRD_ROLE_DEFINITIONS.map((role) => [role.id, role]))
);

export function getRoleMeta(role) {
  const key = String(role || '')
    .trim()
    .toUpperCase();
  return (
    ROLE_META_MAP[key] || {
      id: key || 'UNKNOWN',
      label: key || 'Unknown Role',
      portal: 'Platform',
      description: 'Role defined by backend authorization policy.',
    }
  );
}

export const USER_STATUS_OPTIONS = Object.freeze([
  { value: 'ACTIVE', label: 'Active', variant: 'success' },
  { value: 'INVITED', label: 'Invited', variant: 'info' },
  { value: 'SUSPENDED', label: 'Suspended', variant: 'danger' },
  { value: 'INACTIVE', label: 'Inactive', variant: 'neutral' },
]);

const USER_STATUS_MAP = Object.freeze(
  Object.fromEntries(USER_STATUS_OPTIONS.map((item) => [item.value, item]))
);

export function getUserStatusMeta(status) {
  const key = String(status || '')
    .trim()
    .toUpperCase();
  return (
    USER_STATUS_MAP[key] || { value: key || 'ACTIVE', label: key || 'Active', variant: 'neutral' }
  );
}

export const DIGEST_FREQUENCY_OPTIONS = Object.freeze([
  { value: 'IMMEDIATE', label: 'Immediate (real-time)' },
  { value: 'HOURLY', label: 'Hourly summary' },
  { value: 'DAILY', label: 'Daily digest' },
  { value: 'WEEKLY', label: 'Weekly digest' },
]);

export const TIMEZONE_OPTIONS = Object.freeze([
  'Asia/Kolkata',
  'UTC',
  'Asia/Dubai',
  'Europe/London',
  'America/New_York',
  'Asia/Singapore',
]);

export const CURRENCY_OPTIONS = Object.freeze(['INR', 'USD', 'EUR', 'GBP', 'AED']);

const optionalEmailField = z
  .string()
  .trim()
  .max(160, 'Email must be 160 characters or fewer.')
  .refine((val) => val === '' || /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(val), {
    message: 'Enter a valid email address or leave blank.',
  });

const optionalUrlField = z
  .string()
  .trim()
  .max(240, 'URL must be 240 characters or fewer.')
  .refine((val) => val === '' || /^https?:\/\/.+/i.test(val), {
    message: 'Enter a valid http:// or https:// URL or leave blank.',
  });

export const userFormSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, 'Full name must be at least 2 characters.')
    .max(120, 'Full name must be 120 characters or fewer.'),
  email: z
    .string()
    .trim()
    .min(1, 'Email address is required.')
    .email('Enter a valid work or client email address.')
    .max(160, 'Email must be 160 characters or fewer.'),
  role: z.enum(PRD_ROLE_IDS, {
    errorMap: () => ({ message: 'Select a valid platform role.' }),
  }),
  department: z.string().trim().max(100, 'Department must be 100 characters or fewer.').default(''),
  jobTitle: z.string().trim().max(100, 'Job title must be 100 characters or fewer.').default(''),
  status: z.enum(['ACTIVE', 'INVITED', 'SUSPENDED', 'INACTIVE']).default('INVITED'),
  password: z
    .string()
    .max(128, 'Password must be 128 characters or fewer.')
    .refine((val) => val === '' || val.length >= 8, {
      message: 'Password must be at least 8 characters when provided.',
    })
    .default(''),
});

export const organizationSettingsSchema = z.object({
  companyName: z
    .string()
    .trim()
    .min(2, 'Company display name must be at least 2 characters.')
    .max(150, 'Company display name must be 150 characters or fewer.'),
  legalName: z.string().trim().max(180, 'Legal name must be 180 characters or fewer.').default(''),
  supportEmail: z
    .string()
    .trim()
    .min(1, 'Primary support email is required.')
    .email('Enter a valid support email address.')
    .max(160, 'Support email must be 160 characters or fewer.'),
  supportPhone: z
    .string()
    .trim()
    .max(40, 'Support phone must be 40 characters or fewer.')
    .default(''),
  websiteUrl: optionalUrlField.default(''),
  defaultTimezone: z
    .string()
    .trim()
    .min(2, 'Default timezone is required.')
    .max(64, 'Timezone must be 64 characters or fewer.'),
  defaultCurrency: z
    .string()
    .trim()
    .min(3, 'Default currency code is required.')
    .max(10, 'Currency code must be 10 characters or fewer.'),
  gstOrTaxId: z.string().trim().max(60, 'Tax ID must be 60 characters or fewer.').default(''),
  businessAddress: z
    .string()
    .trim()
    .max(300, 'Business address must be 300 characters or fewer.')
    .default(''),
  paymentBeneficiaryName: z
    .string()
    .trim()
    .max(200, 'Beneficiary name must be 200 characters or fewer.')
    .default(''),
  paymentBankName: z
    .string()
    .trim()
    .max(150, 'Bank name must be 150 characters or fewer.')
    .default(''),
  paymentAccountNumber: z
    .string()
    .trim()
    .max(80, 'Account number must be 80 characters or fewer.')
    .default(''),
  paymentIfscCode: z
    .string()
    .trim()
    .max(40, 'IFSC / SWIFT code must be 40 characters or fewer.')
    .default(''),
  paymentUpiId: z
    .string()
    .trim()
    .max(120, 'UPI ID must be 120 characters or fewer.')
    .default(''),
  paymentInstructions: z
    .string()
    .trim()
    .max(1000, 'Payment instructions must be 1000 characters or fewer.')
    .default(''),
});

export const notificationSettingsSchema = z.object({
  digestFrequency: z.enum(['IMMEDIATE', 'HOURLY', 'DAILY', 'WEEKLY']).default('DAILY'),
  escalationEmail: optionalEmailField.default(''),
  enableEmailNotifications: z.boolean().default(true),
  enableInAppNotifications: z.boolean().default(true),
  notifyOnNewEnquiry: z.boolean().default(true),
  notifyOnQuotationApproval: z.boolean().default(true),
  notifyOnSupportEscalation: z.boolean().default(true),
  notifyOnInvoiceOverdue: z.boolean().default(true),
});

const planPriceField = z
  .string()
  .trim()
  .min(1, 'Plan price is required.')
  .max(40, 'Plan price must be 40 characters or fewer.');

export const websitePlanPricesSchema = z.object({
  basicPlanPrice: planPriceField,
  standardPlanPrice: planPriceField,
  premiumPlanPrice: planPriceField,
  enterprisePlanPrice: planPriceField,
});

export const cmsContentSettingsSchema = z.object({
  siteTitle: z
    .string()
    .trim()
    .min(2, 'Site title must be at least 2 characters.')
    .max(120, 'Site title must be 120 characters or fewer.'),
  metaDescription: z
    .string()
    .trim()
    .max(300, 'Meta description must be 300 characters or fewer.')
    .default(''),
  announcementBannerEnabled: z.boolean().default(false),
  announcementBannerText: z
    .string()
    .trim()
    .max(200, 'Announcement text must be 200 characters or fewer.')
    .default(''),
  maintenanceMode: z.boolean().default(false),
});

export const cmsSettingsSchema = cmsContentSettingsSchema.extend({
  basicPlanPrice: planPriceField.optional(),
  standardPlanPrice: planPriceField.optional(),
  premiumPlanPrice: planPriceField.optional(),
  enterprisePlanPrice: planPriceField.optional(),
});

export const adminProfileSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, 'Full name must be at least 2 characters.')
    .max(120, 'Full name must be 120 characters or fewer.'),
  phone: z.string().trim().max(40, 'Phone number must be 40 characters or fewer.').default(''),
  jobTitle: z.string().trim().max(100, 'Job title must be 100 characters or fewer.').default(''),
  department: z.string().trim().max(100, 'Department must be 100 characters or fewer.').default(''),
  timezone: z
    .string()
    .trim()
    .min(2, 'Timezone is required.')
    .max(64, 'Timezone must be 64 characters or fewer.'),
  notifyNewEnquiries: z.boolean().default(true),
  notifySupportEscalations: z.boolean().default(true),
  notifyBillingAlerts: z.boolean().default(true),
  notifySecurityAuditEvents: z.boolean().default(true),
  notifyDailyDigest: z.boolean().default(false),
});
