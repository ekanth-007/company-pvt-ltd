import * as React from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';
import {
  Bell,
  Building2,
  Globe,
  Loader2,
  Lock,
  Save,
  Settings,
  ShieldCheck,
  UserCog,
} from 'lucide-react';
import { Alert } from '@/components/feedback/Alert';
import { ErrorState } from '@/components/feedback/ErrorState';
import { useToast } from '@/components/feedback/ToastProvider';
import { FormField } from '@/components/forms/FormField';
import { Breadcrumbs } from '@/components/navigation/Breadcrumbs';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/Card';
import { Input } from '@/components/ui/Input';
import { WebsitePlanPricesCard } from '@/features/settings/components/WebsitePlanPricesCard';
import { Skeleton } from '@/components/ui/Skeleton';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/Tabs';
import { Textarea } from '@/components/ui/Textarea';
import {
  useCmsSettings,
  useNotificationSettings,
  useOrganizationSettings,
  useUpdateCmsSettingsMutation,
  useUpdateNotificationSettingsMutation,
  useUpdateOrganizationSettingsMutation,
} from '@/features/settings/hooks/useSettingsQueries';
import {
  CURRENCY_OPTIONS,
  DIGEST_FREQUENCY_OPTIONS,
  TIMEZONE_OPTIONS,
  cmsContentSettingsSchema,
  notificationSettingsSchema,
  organizationSettingsSchema,
} from '@/features/settings/schemas/settingsSchemas';
import { API_CONTRACT_PENDING_CODE } from '@/features/settings/services/settingsService';
import { useDocumentTitle } from '@/hooks/useDocumentTitle';
import { formatDate } from '@/lib/utils/formatters';

const selectClassName =
  'flex h-10 w-full rounded-md border border-surface-border bg-surface-white px-3 py-2 text-sm text-ink-primary transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-blue focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50';

const ORG_FORM_FIELDS = [
  'companyName',
  'legalName',
  'supportEmail',
  'supportPhone',
  'websiteUrl',
  'defaultTimezone',
  'defaultCurrency',
  'gstOrTaxId',
  'businessAddress',
  'paymentBeneficiaryName',
  'paymentBankName',
  'paymentAccountNumber',
  'paymentIfscCode',
  'paymentUpiId',
  'paymentInstructions',
];

const NOTIFICATION_FORM_FIELDS = [
  'digestFrequency',
  'escalationEmail',
  'enableEmailNotifications',
  'enableInAppNotifications',
  'notifyOnNewEnquiry',
  'notifyOnQuotationApproval',
  'notifyOnSupportEscalation',
  'notifyOnInvoiceOverdue',
];

const CMS_FORM_FIELDS = [
  'siteTitle',
  'metaDescription',
  'announcementBannerEnabled',
  'announcementBannerText',
  'maintenanceMode',
];

function applyServerFieldErrors(error, form, allowedFields) {
  if (!error?.fieldErrors || typeof error.fieldErrors !== 'object') {
    return;
  }
  for (const [field, msg] of Object.entries(error.fieldErrors)) {
    if (allowedFields.includes(field)) {
      form.setError(field, { type: 'server', message: String(msg) });
    }
  }
}

/**
 * Phase 10 Organization, Notification & API-Gated Website Settings (`/admin/settings`).
 */
export function OrganizationSettingsPage() {
  useDocumentTitle('Organization & Platform Settings');
  const { toast } = useToast();
  const [searchParams, setSearchParams] = useSearchParams();
  const rawTab = searchParams.get('tab');
  const initialTab = ['organization', 'notifications', 'cms'].includes(rawTab)
    ? rawTab
    : 'organization';
  const [activeTab, setActiveTab] = React.useState(initialTab);

  React.useEffect(() => {
    if (['organization', 'notifications', 'cms'].includes(rawTab) && rawTab !== activeTab) {
      setActiveTab(rawTab);
    }
  }, [rawTab, activeTab]);

  const handleTabChange = (nextTab) => {
    setActiveTab(nextTab);
    const next = new URLSearchParams(searchParams);
    next.set('tab', nextTab);
    setSearchParams(next, { replace: true });
  };

  const orgQuery = useOrganizationSettings();
  const notifQuery = useNotificationSettings();
  const cmsQuery = useCmsSettings();

  const orgSettings = orgQuery.data?.item || null;
  const notifSettings = notifQuery.data?.item || null;
  const cmsData = cmsQuery.data || null;

  const canEditOrg = orgQuery.data?.capabilities?.canEdit !== false;
  const canEditNotif = notifQuery.data?.capabilities?.canEdit !== false;
  const hasCmsApi = Boolean(cmsData?.hasCmsApi);
  const canEditCms = Boolean(cmsData?.capabilities?.canEditCms);

  const orgForm = useForm({
    resolver: zodResolver(organizationSettingsSchema),
    defaultValues: {
      companyName: '',
      legalName: '',
      supportEmail: '',
      supportPhone: '',
      websiteUrl: '',
      defaultTimezone: 'Asia/Kolkata',
      defaultCurrency: 'INR',
      gstOrTaxId: '',
      businessAddress: '',
      paymentBeneficiaryName: '',
      paymentBankName: '',
      paymentAccountNumber: '',
      paymentIfscCode: '',
      paymentUpiId: '',
      paymentInstructions: '',
    },
  });

  const notifForm = useForm({
    resolver: zodResolver(notificationSettingsSchema),
    defaultValues: {
      digestFrequency: 'DAILY',
      escalationEmail: '',
      enableEmailNotifications: true,
      enableInAppNotifications: true,
      notifyOnNewEnquiry: true,
      notifyOnQuotationApproval: true,
      notifyOnSupportEscalation: true,
      notifyOnInvoiceOverdue: true,
    },
  });

  const cmsForm = useForm({
    resolver: zodResolver(cmsContentSettingsSchema),
    defaultValues: {
      siteTitle: '',
      metaDescription: '',
      announcementBannerEnabled: false,
      announcementBannerText: '',
      maintenanceMode: false,
    },
  });

  React.useEffect(() => {
    if (orgSettings) {
      orgForm.reset({
        companyName: orgSettings.companyName || '',
        legalName: orgSettings.legalName || '',
        supportEmail: orgSettings.supportEmail || '',
        supportPhone: orgSettings.supportPhone || '',
        websiteUrl: orgSettings.websiteUrl || '',
        defaultTimezone: orgSettings.defaultTimezone || 'Asia/Kolkata',
        defaultCurrency: orgSettings.defaultCurrency || 'INR',
        gstOrTaxId: orgSettings.gstOrTaxId || '',
        businessAddress: orgSettings.businessAddress || '',
        paymentBeneficiaryName: orgSettings.paymentBeneficiaryName || '',
        paymentBankName: orgSettings.paymentBankName || '',
        paymentAccountNumber: orgSettings.paymentAccountNumber || '',
        paymentIfscCode: orgSettings.paymentIfscCode || '',
        paymentUpiId: orgSettings.paymentUpiId || '',
        paymentInstructions: orgSettings.paymentInstructions || '',
      });
    }
  }, [orgSettings, orgForm]);

  React.useEffect(() => {
    if (notifSettings) {
      notifForm.reset({
        digestFrequency: notifSettings.digestFrequency || 'DAILY',
        escalationEmail: notifSettings.escalationEmail || '',
        enableEmailNotifications: Boolean(notifSettings.enableEmailNotifications),
        enableInAppNotifications: Boolean(notifSettings.enableInAppNotifications),
        notifyOnNewEnquiry: Boolean(notifSettings.notifyOnNewEnquiry),
        notifyOnQuotationApproval: Boolean(notifSettings.notifyOnQuotationApproval),
        notifyOnSupportEscalation: Boolean(notifSettings.notifyOnSupportEscalation),
        notifyOnInvoiceOverdue: Boolean(notifSettings.notifyOnInvoiceOverdue),
      });
    }
  }, [notifSettings, notifForm]);

  React.useEffect(() => {
    if (cmsData?.hasCmsApi && cmsData?.item) {
      cmsForm.reset({
        siteTitle: cmsData.item.siteTitle || '',
        metaDescription: cmsData.item.metaDescription || '',
        announcementBannerEnabled: Boolean(cmsData.item.announcementBannerEnabled),
        announcementBannerText: cmsData.item.announcementBannerText || '',
        maintenanceMode: Boolean(cmsData.item.maintenanceMode),
      });
    }
  }, [cmsData, cmsForm]);

  const updateOrgMutation = useUpdateOrganizationSettingsMutation({
    onSuccess: () => {
      toast({
        title: 'Organization settings saved',
        description: 'Company profile and default platform preferences were updated.',
        variant: 'success',
      });
    },
    onError: (err) => {
      applyServerFieldErrors(err, orgForm, ORG_FORM_FIELDS);
    },
  });

  const updateNotifMutation = useUpdateNotificationSettingsMutation({
    onSuccess: () => {
      toast({
        title: 'Notification settings saved',
        description: 'Organization notification channels and escalation triggers were updated.',
        variant: 'success',
      });
    },
    onError: (err) => {
      applyServerFieldErrors(err, notifForm, NOTIFICATION_FORM_FIELDS);
    },
  });

  const updateCmsMutation = useUpdateCmsSettingsMutation({
    onSuccess: () => {
      toast({
        title: 'Website content settings saved',
        description: 'Public website CMS settings were updated via backend CMS API.',
        variant: 'success',
      });
    },
    onError: (err) => {
      applyServerFieldErrors(err, cmsForm, CMS_FORM_FIELDS);
    },
  });

  const isOrgContractPending = orgQuery.error?.code === API_CONTRACT_PENDING_CODE;
  const isNotifContractPending = notifQuery.error?.code === API_CONTRACT_PENDING_CODE;

  return (
    <div className="space-y-6">
      <Breadcrumbs items={[{ label: 'Admin', to: '/admin' }, { label: 'Settings' }]} />

      <div className="flex flex-col gap-4 rounded-none border border-surface-border border-t-2 border-t-navy-950 bg-surface-white p-5 sm:flex-row sm:items-center sm:justify-between sm:p-6">
        <div className="space-y-1.5">
          <div className="flex flex-wrap items-center gap-2">
            <Badge variant="internal" icon={Settings}>
              Administration
            </Badge>
            <Badge variant="info" icon={Building2}>
              Platform Configuration
            </Badge>
          </div>
          <h1 className="type-page-title">Organization &amp; Platform Settings</h1>
          <p className="max-w-2xl text-sm text-ink-muted">
            Configure organization details, operational notification policies, and CMS-backed public
            website settings when enabled by backend APIs.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Button variant="outline" size="sm" asChild>
            <Link to="/admin/users">
              <ShieldCheck className="h-4 w-4" aria-hidden="true" />
              <span>Users &amp; Roles</span>
            </Link>
          </Button>
          <Button variant="outline" size="sm" asChild>
            <Link to="/admin/profile">
              <UserCog className="h-4 w-4" aria-hidden="true" />
              <span>Admin Profile</span>
            </Link>
          </Button>
        </div>
      </div>

      <Tabs value={activeTab} onValueChange={handleTabChange}>
        <TabsList aria-label="Settings sections">
          <TabsTrigger value="organization">Organization Settings</TabsTrigger>
          <TabsTrigger value="notifications">Notification Settings</TabsTrigger>
          <TabsTrigger value="cms">Public Website Content</TabsTrigger>
        </TabsList>

        <TabsContent value="organization">
          {orgQuery.isLoading ? (
            <Card>
              <CardContent className="space-y-4 p-6">
                <Skeleton className="h-6 w-48" />
                <Skeleton className="h-40 w-full" />
              </CardContent>
            </Card>
          ) : isOrgContractPending ? (
            <ErrorState
              title="Organization Settings API Contract Pending"
              description={orgQuery.error.message}
              onRetry={() => orgQuery.refetch()}
              retryLabel="Retry"
            />
          ) : orgQuery.isError ? (
            <ErrorState
              title="Unable to load organization settings"
              description={orgQuery.error.message}
              onRetry={() => orgQuery.refetch()}
              retryLabel="Retry"
            />
          ) : orgSettings ? (
            <Card>
              <CardHeader>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <CardTitle className="text-base">Company &amp; Regional Defaults</CardTitle>
                    <CardDescription>
                      Manage Friendship company contact details, timezone, currency display code,
                      and registered address.
                    </CardDescription>
                  </div>
                  {orgSettings.updatedAt ? (
                    <span className="text-xs text-ink-muted">
                      Last updated: {formatDate(orgSettings.updatedAt)}
                    </span>
                  ) : null}
                </div>
              </CardHeader>
              <CardContent>
                {!canEditOrg ? (
                  <Alert variant="info" title="Read-only access" className="mb-4">
                    You can review organization configuration, but <code>settings:write</code>{' '}
                    permission is required to save changes.
                  </Alert>
                ) : null}

                {updateOrgMutation.isError ? (
                  <Alert
                    variant="error"
                    title="Unable to save organization settings"
                    className="mb-4"
                  >
                    {updateOrgMutation.error?.message || 'Organization settings update failed.'}
                  </Alert>
                ) : null}

                <form
                  onSubmit={orgForm.handleSubmit((values) => updateOrgMutation.mutate(values))}
                  className="space-y-5"
                  noValidate
                >
                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                    <FormField
                      id="org-company-name"
                      label="Company Display Name"
                      required
                      error={orgForm.formState.errors.companyName?.message}
                    >
                      <Input
                        {...orgForm.register('companyName')}
                        disabled={!canEditOrg || updateOrgMutation.isPending}
                      />
                    </FormField>

                    <FormField
                      id="org-legal-name"
                      label="Registered Legal Name"
                      error={orgForm.formState.errors.legalName?.message}
                    >
                      <Input
                        {...orgForm.register('legalName')}
                        disabled={!canEditOrg || updateOrgMutation.isPending}
                      />
                    </FormField>

                    <FormField
                      id="org-support-email"
                      label="Primary Support Email"
                      required
                      error={orgForm.formState.errors.supportEmail?.message}
                    >
                      <Input
                        type="email"
                        {...orgForm.register('supportEmail')}
                        disabled={!canEditOrg || updateOrgMutation.isPending}
                      />
                    </FormField>

                    <FormField
                      id="org-support-phone"
                      label="Support Phone"
                      error={orgForm.formState.errors.supportPhone?.message}
                    >
                      <Input
                        {...orgForm.register('supportPhone')}
                        disabled={!canEditOrg || updateOrgMutation.isPending}
                      />
                    </FormField>

                    <FormField
                      id="org-website-url"
                      label="Corporate Website URL"
                      error={orgForm.formState.errors.websiteUrl?.message}
                    >
                      <Input
                        type="url"
                        {...orgForm.register('websiteUrl')}
                        disabled={!canEditOrg || updateOrgMutation.isPending}
                      />
                    </FormField>

                    <FormField
                      id="org-tax-id"
                      label="GST / Tax Registration ID"
                      error={orgForm.formState.errors.gstOrTaxId?.message}
                    >
                      <Input
                        {...orgForm.register('gstOrTaxId')}
                        disabled={!canEditOrg || updateOrgMutation.isPending}
                      />
                    </FormField>

                    <FormField
                      id="org-timezone"
                      label="Default Timezone"
                      required
                      error={orgForm.formState.errors.defaultTimezone?.message}
                    >
                      <select
                        {...orgForm.register('defaultTimezone')}
                        className={selectClassName}
                        disabled={!canEditOrg || updateOrgMutation.isPending}
                      >
                        {TIMEZONE_OPTIONS.map((tz) => (
                          <option key={tz} value={tz}>
                            {tz}
                          </option>
                        ))}
                      </select>
                    </FormField>

                    <FormField
                      id="org-currency"
                      label="Display Currency Code"
                      required
                      hint="Display preference only; backend calculates all financial totals."
                      error={orgForm.formState.errors.defaultCurrency?.message}
                    >
                      <select
                        {...orgForm.register('defaultCurrency')}
                        className={selectClassName}
                        disabled={!canEditOrg || updateOrgMutation.isPending}
                      >
                        {CURRENCY_OPTIONS.map((code) => (
                          <option key={code} value={code}>
                            {code}
                          </option>
                        ))}
                      </select>
                    </FormField>
                  </div>

                  <FormField
                    id="org-business-address"
                    label="Business Address"
                    error={orgForm.formState.errors.businessAddress?.message}
                  >
                    <Textarea
                      rows={3}
                      {...orgForm.register('businessAddress')}
                      disabled={!canEditOrg || updateOrgMutation.isPending}
                    />
                  </FormField>

                  <div className="space-y-4 rounded-none border border-surface-border bg-surface-canvas/40 p-4">
                    <div>
                      <h3 className="text-sm font-semibold text-navy-950">
                        Company Bank &amp; UPI Payment Details
                      </h3>
                      <p className="text-xs text-ink-muted">
                        Displayed in the Client Portal Billing workspace so clients know where to
                        send invoice payments.
                      </p>
                    </div>
                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                      <FormField
                        id="org-payment-beneficiary"
                        label="Account Beneficiary Name"
                        error={orgForm.formState.errors.paymentBeneficiaryName?.message}
                      >
                        <Input
                          placeholder="e.g. Friendship IT Services Pvt. Ltd."
                          {...orgForm.register('paymentBeneficiaryName')}
                          disabled={!canEditOrg || updateOrgMutation.isPending}
                        />
                      </FormField>

                      <FormField
                        id="org-payment-bank"
                        label="Bank Name"
                        error={orgForm.formState.errors.paymentBankName?.message}
                      >
                        <Input
                          placeholder="e.g. HDFC Bank"
                          {...orgForm.register('paymentBankName')}
                          disabled={!canEditOrg || updateOrgMutation.isPending}
                        />
                      </FormField>

                      <FormField
                        id="org-payment-account"
                        label="Bank Account Number"
                        error={orgForm.formState.errors.paymentAccountNumber?.message}
                      >
                        <Input
                          placeholder="e.g. 50200012345678"
                          {...orgForm.register('paymentAccountNumber')}
                          disabled={!canEditOrg || updateOrgMutation.isPending}
                        />
                      </FormField>

                      <FormField
                        id="org-payment-ifsc"
                        label="IFSC / SWIFT Code"
                        error={orgForm.formState.errors.paymentIfscCode?.message}
                      >
                        <Input
                          placeholder="e.g. HDFC0000123"
                          {...orgForm.register('paymentIfscCode')}
                          disabled={!canEditOrg || updateOrgMutation.isPending}
                        />
                      </FormField>

                      <FormField
                        id="org-payment-upi"
                        label="UPI ID"
                        error={orgForm.formState.errors.paymentUpiId?.message}
                      >
                        <Input
                          placeholder="e.g. friendship@hdfcbank"
                          {...orgForm.register('paymentUpiId')}
                          disabled={!canEditOrg || updateOrgMutation.isPending}
                        />
                      </FormField>
                    </div>

                    <FormField
                      id="org-payment-instructions"
                      label="Payment Instructions for Clients"
                      error={orgForm.formState.errors.paymentInstructions?.message}
                    >
                      <Textarea
                        rows={2}
                        placeholder="e.g. Mention your Invoice Number in payment remarks and submit your UTR below."
                        {...orgForm.register('paymentInstructions')}
                        disabled={!canEditOrg || updateOrgMutation.isPending}
                      />
                    </FormField>
                  </div>

                  <div className="flex justify-end">
                    <Button type="submit" disabled={!canEditOrg || updateOrgMutation.isPending}>
                      {updateOrgMutation.isPending ? (
                        <>
                          <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                          <span>Saving...</span>
                        </>
                      ) : (
                        <>
                          <Save className="h-4 w-4" aria-hidden="true" />
                          <span>Save Organization Settings</span>
                        </>
                      )}
                    </Button>
                  </div>
                </form>
              </CardContent>
            </Card>
          ) : null}
        </TabsContent>

        <TabsContent value="notifications">
          {notifQuery.isLoading ? (
            <Card>
              <CardContent className="space-y-4 p-6">
                <Skeleton className="h-6 w-48" />
                <Skeleton className="h-40 w-full" />
              </CardContent>
            </Card>
          ) : isNotifContractPending ? (
            <ErrorState
              title="Notification Settings API Contract Pending"
              description={notifQuery.error.message}
              onRetry={() => notifQuery.refetch()}
              retryLabel="Retry"
            />
          ) : notifQuery.isError ? (
            <ErrorState
              title="Unable to load notification settings"
              description={notifQuery.error.message}
              onRetry={() => notifQuery.refetch()}
              retryLabel="Retry"
            />
          ) : notifSettings ? (
            <Card>
              <CardHeader>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <CardTitle className="flex items-center gap-2 text-base">
                      <Bell className="h-4 w-4 text-brand-blue" aria-hidden="true" />
                      <span>Organization Notification Routing</span>
                    </CardTitle>
                    <CardDescription>
                      Configure digest cadence, escalation routing, and operational alert triggers.
                    </CardDescription>
                  </div>
                  {notifSettings.updatedAt ? (
                    <span className="text-xs text-ink-muted">
                      Last updated: {formatDate(notifSettings.updatedAt)}
                    </span>
                  ) : null}
                </div>
              </CardHeader>
              <CardContent>
                {!canEditNotif ? (
                  <Alert variant="info" title="Read-only access" className="mb-4">
                    You can review notification routing rules, but <code>settings:write</code>{' '}
                    permission is required to save changes.
                  </Alert>
                ) : null}

                {updateNotifMutation.isError ? (
                  <Alert
                    variant="error"
                    title="Unable to save notification settings"
                    className="mb-4"
                  >
                    {updateNotifMutation.error?.message || 'Notification settings update failed.'}
                  </Alert>
                ) : null}

                <form
                  onSubmit={notifForm.handleSubmit((values) => updateNotifMutation.mutate(values))}
                  className="space-y-5"
                  noValidate
                >
                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                    <FormField
                      id="notif-digest-frequency"
                      label="Digest Frequency"
                      required
                      error={notifForm.formState.errors.digestFrequency?.message}
                    >
                      <select
                        {...notifForm.register('digestFrequency')}
                        className={selectClassName}
                        disabled={!canEditNotif || updateNotifMutation.isPending}
                      >
                        {DIGEST_FREQUENCY_OPTIONS.map((option) => (
                          <option key={option.value} value={option.value}>
                            {option.label}
                          </option>
                        ))}
                      </select>
                    </FormField>

                    <FormField
                      id="notif-escalation-email"
                      label="Escalation Distribution Email"
                      error={notifForm.formState.errors.escalationEmail?.message}
                    >
                      <Input
                        type="email"
                        {...notifForm.register('escalationEmail')}
                        placeholder="escalations@friendship.example"
                        disabled={!canEditNotif || updateNotifMutation.isPending}
                      />
                    </FormField>
                  </div>

                  <fieldset className="space-y-3 rounded-none border border-surface-border bg-surface-canvas/50 p-4">
                    <legend className="px-1 text-xs font-semibold font-mono text-ink-muted">
                      Delivery Channels &amp; Operational Events
                    </legend>

                    <label className="flex cursor-pointer items-center gap-2.5 text-sm text-ink-primary">
                      <input
                        type="checkbox"
                        {...notifForm.register('enableEmailNotifications')}
                        disabled={!canEditNotif || updateNotifMutation.isPending}
                        className="h-4 w-4 rounded border-surface-border text-brand-blue focus:ring-brand-blue"
                      />
                      <span>Enable transactional email notifications</span>
                    </label>

                    <label className="flex cursor-pointer items-center gap-2.5 text-sm text-ink-primary">
                      <input
                        type="checkbox"
                        {...notifForm.register('enableInAppNotifications')}
                        disabled={!canEditNotif || updateNotifMutation.isPending}
                        className="h-4 w-4 rounded border-surface-border text-brand-blue focus:ring-brand-blue"
                      />
                      <span>Enable in-app portal notification center alerts</span>
                    </label>

                    <label className="flex cursor-pointer items-center gap-2.5 text-sm text-ink-primary">
                      <input
                        type="checkbox"
                        {...notifForm.register('notifyOnNewEnquiry')}
                        disabled={!canEditNotif || updateNotifMutation.isPending}
                        className="h-4 w-4 rounded border-surface-border text-brand-blue focus:ring-brand-blue"
                      />
                      <span>Alert sales managers when new website enquiries arrive</span>
                    </label>

                    <label className="flex cursor-pointer items-center gap-2.5 text-sm text-ink-primary">
                      <input
                        type="checkbox"
                        {...notifForm.register('notifyOnQuotationApproval')}
                        disabled={!canEditNotif || updateNotifMutation.isPending}
                        className="h-4 w-4 rounded border-surface-border text-brand-blue focus:ring-brand-blue"
                      />
                      <span>Alert account owners on client quotation approvals</span>
                    </label>

                    <label className="flex cursor-pointer items-center gap-2.5 text-sm text-ink-primary">
                      <input
                        type="checkbox"
                        {...notifForm.register('notifyOnSupportEscalation')}
                        disabled={!canEditNotif || updateNotifMutation.isPending}
                        className="h-4 w-4 rounded border-surface-border text-brand-blue focus:ring-brand-blue"
                      />
                      <span>Alert operations leads on high-priority support escalations</span>
                    </label>

                    <label className="flex cursor-pointer items-center gap-2.5 text-sm text-ink-primary">
                      <input
                        type="checkbox"
                        {...notifForm.register('notifyOnInvoiceOverdue')}
                        disabled={!canEditNotif || updateNotifMutation.isPending}
                        className="h-4 w-4 rounded border-surface-border text-brand-blue focus:ring-brand-blue"
                      />
                      <span>Alert finance owners when backend marks invoices overdue</span>
                    </label>
                  </fieldset>

                  <div className="flex justify-end">
                    <Button type="submit" disabled={!canEditNotif || updateNotifMutation.isPending}>
                      {updateNotifMutation.isPending ? (
                        <>
                          <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                          <span>Saving...</span>
                        </>
                      ) : (
                        <>
                          <Save className="h-4 w-4" aria-hidden="true" />
                          <span>Save Notification Settings</span>
                        </>
                      )}
                    </Button>
                  </div>
                </form>
              </CardContent>
            </Card>
          ) : null}
        </TabsContent>

        <TabsContent value="cms">
          <WebsitePlanPricesCard className="mb-6" />
          {cmsQuery.isLoading ? (
            <Card>
              <CardContent className="space-y-4 p-6">
                <Skeleton className="h-6 w-56" />
                <Skeleton className="h-28 w-full" />
              </CardContent>
            </Card>
          ) : cmsQuery.isError ? (
            <ErrorState
              title="Unable to inspect CMS settings"
              description={cmsQuery.error.message}
              onRetry={() => cmsQuery.refetch()}
              retryLabel="Retry"
            />
          ) : !hasCmsApi ? (
            <Card>
              <CardHeader>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <CardTitle className="flex items-center gap-2 text-base">
                    <Globe className="h-4 w-4 text-ink-muted" aria-hidden="true" />
                    <span>Public Website Content Settings</span>
                  </CardTitle>
                  <Badge variant="neutral" icon={Lock}>
                    CMS API Not Configured
                  </Badge>
                </div>
                <CardDescription>
                  Public website content editing is strictly gated on an approved backend CMS API.
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <Alert variant="info" title="CMS API Not Configured">
                  Public website content settings are unavailable because no backend CMS API
                  endpoint (<code>VITE_CMS_SETTINGS_ENDPOINT</code>) and{' '}
                  <code>capabilities.hasCmsApi</code> flag are active. Corporate website pages
                  continue to serve reviewed static content until a CMS contract is approved.
                </Alert>
                {cmsData?.reason ? (
                  <p className="text-xs text-ink-muted">Status detail: {cmsData.reason}</p>
                ) : null}
              </CardContent>
            </Card>
          ) : (
            <Card>
              <CardHeader>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <CardTitle className="text-base">Public Website Content Settings</CardTitle>
                    <CardDescription>
                      Manage CMS-backed public website metadata and announcement banners.
                    </CardDescription>
                  </div>
                  <Badge variant="success">CMS API Active</Badge>
                </div>
              </CardHeader>
              <CardContent>
                {!canEditCms ? (
                  <Alert variant="info" title="Read-only access" className="mb-4">
                    You can review website metadata settings, but <code>settings:write</code>{' '}
                    permission is required to save changes.
                  </Alert>
                ) : null}

                {updateCmsMutation.isError ? (
                  <Alert variant="error" title="Unable to save CMS settings" className="mb-4">
                    {updateCmsMutation.error?.message || 'CMS settings update failed.'}
                  </Alert>
                ) : null}

                <form
                  onSubmit={cmsForm.handleSubmit((values) => updateCmsMutation.mutate(values))}
                  className="space-y-5"
                  noValidate
                >
                  <FormField
                    id="cms-site-title"
                    label="Public Site Title"
                    required
                    error={cmsForm.formState.errors.siteTitle?.message}
                  >
                    <Input
                      {...cmsForm.register('siteTitle')}
                      disabled={!canEditCms || updateCmsMutation.isPending}
                    />
                  </FormField>

                  <FormField
                    id="cms-meta-description"
                    label="Default SEO Meta Description"
                    error={cmsForm.formState.errors.metaDescription?.message}
                  >
                    <Textarea
                      rows={3}
                      {...cmsForm.register('metaDescription')}
                      disabled={!canEditCms || updateCmsMutation.isPending}
                    />
                  </FormField>

                  <FormField
                    id="cms-banner-text"
                    label="Announcement Banner Text"
                    error={cmsForm.formState.errors.announcementBannerText?.message}
                  >
                    <Input
                      {...cmsForm.register('announcementBannerText')}
                      disabled={!canEditCms || updateCmsMutation.isPending}
                    />
                  </FormField>

                  <fieldset className="space-y-3 rounded-none border border-surface-border bg-surface-canvas/50 p-4">
                    <legend className="px-1 text-xs font-semibold font-mono text-ink-muted">
                      Publishing Flags
                    </legend>

                    <label className="flex cursor-pointer items-center gap-2.5 text-sm text-ink-primary">
                      <input
                        type="checkbox"
                        {...cmsForm.register('announcementBannerEnabled')}
                        disabled={!canEditCms || updateCmsMutation.isPending}
                        className="h-4 w-4 rounded border-surface-border text-brand-blue focus:ring-brand-blue"
                      />
                      <span>Display announcement banner on public website</span>
                    </label>

                    <label className="flex cursor-pointer items-center gap-2.5 text-sm text-ink-primary">
                      <input
                        type="checkbox"
                        {...cmsForm.register('maintenanceMode')}
                        disabled={!canEditCms || updateCmsMutation.isPending}
                        className="h-4 w-4 rounded border-surface-border text-brand-blue focus:ring-brand-blue"
                      />
                      <span>Enable public maintenance notice</span>
                    </label>
                  </fieldset>

                  <div className="flex justify-end">
                    <Button type="submit" disabled={!canEditCms || updateCmsMutation.isPending}>
                      {updateCmsMutation.isPending ? (
                        <>
                          <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                          <span>Saving...</span>
                        </>
                      ) : (
                        <>
                          <Save className="h-4 w-4" aria-hidden="true" />
                          <span>Save Website Content Settings</span>
                        </>
                      )}
                    </Button>
                  </div>
                </form>
              </CardContent>
            </Card>
          )}
        </TabsContent>
      </Tabs>
    </div>
  );
}
