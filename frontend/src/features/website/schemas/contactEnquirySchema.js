import { z } from 'zod';
import { emailSchema, nonEmptyString } from '@/lib/validation/commonSchemas';

export const SERVICE_INTEREST_OPTIONS = [
  { value: 'custom-software', label: 'Custom Software Development' },
  { value: 'web-applications', label: 'Web Applications' },
  { value: 'mobile-applications', label: 'Mobile Applications' },
  { value: 'ai-ml-automation', label: 'AI/ML & Automation' },
  { value: 'cloud-consulting', label: 'Cloud Consulting' },
  { value: 'ui-ux-design', label: 'UI/UX Design' },
  { value: 'cybersecurity', label: 'Cybersecurity Advisory' },
  { value: 'it-consulting', label: 'IT Consulting & Digital Transformation' },
  { value: 'enterprise-integrations', label: 'Enterprise Integrations' },
  { value: 'maintenance-support', label: 'Maintenance & Support' },
];

export const BUDGET_RANGE_OPTIONS = [
  { value: 'undecided', label: 'Still scoping / Need discovery estimate' },
  { value: 'under-5l', label: 'Under INR 5L (Discovery / Starter)' },
  { value: '5l-15l', label: 'INR 5L – 15L' },
  { value: '15l-35l', label: 'INR 15L – 35L' },
  { value: '35l-plus', label: 'INR 35L+' },
];

export const TIMELINE_OPTIONS = [
  { value: 'immediate', label: 'Within 2–4 weeks' },
  { value: '1-3-months', label: '1–3 months' },
  { value: '3-6-months', label: '3–6 months' },
  { value: 'exploratory', label: 'Exploratory / Flexible' },
];

const serviceValues = SERVICE_INTEREST_OPTIONS.map((item) => item.value);
const budgetValues = BUDGET_RANGE_OPTIONS.map((item) => item.value);
const timelineValues = TIMELINE_OPTIONS.map((item) => item.value);

const optionalPhoneSchema = z
  .string()
  .trim()
  .refine(
    (val) => val === '' || /^[+\d\s()-]{7,20}$/.test(val),
    'Enter a valid phone number (7–20 digits or formatting characters)'
  );

const optionalCompanySchema = z
  .string()
  .trim()
  .max(150, 'Company name must be at most 150 characters');

export const contactEnquirySchema = z.object({
  name: nonEmptyString('Full name', 2, 120),
  email: emailSchema,
  phone: optionalPhoneSchema,
  company: optionalCompanySchema,
  serviceInterest: z
    .string({ required_error: 'Please select a service interest' })
    .min(1, 'Please select a service interest')
    .refine((val) => serviceValues.includes(val), 'Please select a valid service interest'),
  budgetRange: z
    .string({ required_error: 'Please select an indicative budget range' })
    .min(1, 'Please select an indicative budget range')
    .refine((val) => budgetValues.includes(val), 'Please select a valid budget range'),
  timeline: z
    .string({ required_error: 'Please select a target timeline' })
    .min(1, 'Please select a target timeline')
    .refine((val) => timelineValues.includes(val), 'Please select a valid target timeline'),
  message: nonEmptyString('Project details', 20, 2000),
  consent: z
    .boolean()
    .refine(
      (val) => val === true,
      'Please confirm consent so our team can respond to your enquiry'
    ),
});

export const contactEnquiryDefaultValues = {
  name: '',
  email: '',
  phone: '',
  company: '',
  serviceInterest: '',
  budgetRange: '',
  timeline: '',
  message: '',
  consent: false,
};
