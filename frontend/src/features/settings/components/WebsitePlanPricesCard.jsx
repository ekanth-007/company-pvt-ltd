import * as React from 'react';
import { Link } from 'react-router-dom';
import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';
import { ArrowUpRight, IndianRupee, Loader2, RefreshCw, Save } from 'lucide-react';
import { Alert } from '@/components/feedback/Alert';
import { useOptionalToast } from '@/components/feedback/ToastProvider';
import { FormField } from '@/components/forms/FormField';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/Card';
import { Input } from '@/components/ui/Input';
import { useIsSuperAdmin } from '@/features/auth/hooks/useAuth';
import {
  useCmsSettings,
  useUpdateCmsSettingsMutation,
} from '@/features/settings/hooks/useSettingsQueries';
import { websitePlanPricesSchema } from '@/features/settings/schemas/settingsSchemas';
import { DEFAULT_WEBSITE_PLAN_PRICES } from '@/features/settings/services/settingsService';
import { cn } from '@/lib/utils/cn';

const PLAN_PRICE_FIELDS = [
  { name: 'basicPlanPrice', id: 'website-price-basic', label: 'Basic Plan', placeholder: '₹2,999' },
  {
    name: 'standardPlanPrice',
    id: 'website-price-standard',
    label: 'Standard Plan',
    placeholder: '₹4,999',
  },
  {
    name: 'premiumPlanPrice',
    id: 'website-price-premium',
    label: 'Premium Plan',
    placeholder: '₹12,999',
  },
  {
    name: 'enterprisePlanPrice',
    id: 'website-price-enterprise',
    label: 'Enterprise Plan',
    placeholder: '₹24,999+',
  },
];

const FALLBACK_SITE_TITLE = 'Friendship — Building Strong Connections Through Technology';

/**
 * Super Admin control to update the 4 Custom Website Development plan prices
 * displayed on the public `/pricing` page via the CMS settings backend API.
 */
export function WebsitePlanPricesCard({ className }) {
  const isSuperAdmin = useIsSuperAdmin();
  const toastContext = useOptionalToast();
  const cmsQuery = useCmsSettings({ enabled: isSuperAdmin });
  const cmsItem = cmsQuery.data?.item || null;

  const form = useForm({
    resolver: zodResolver(websitePlanPricesSchema),
    defaultValues: DEFAULT_WEBSITE_PLAN_PRICES,
  });

  React.useEffect(() => {
    if (cmsItem) {
      form.reset({
        basicPlanPrice: cmsItem.basicPlanPrice || DEFAULT_WEBSITE_PLAN_PRICES.basicPlanPrice,
        standardPlanPrice:
          cmsItem.standardPlanPrice || DEFAULT_WEBSITE_PLAN_PRICES.standardPlanPrice,
        premiumPlanPrice: cmsItem.premiumPlanPrice || DEFAULT_WEBSITE_PLAN_PRICES.premiumPlanPrice,
        enterprisePlanPrice:
          cmsItem.enterprisePlanPrice || DEFAULT_WEBSITE_PLAN_PRICES.enterprisePlanPrice,
      });
    }
  }, [cmsItem, form]);

  const updateMutation = useUpdateCmsSettingsMutation({
    onSuccess: () => {
      toastContext?.toast?.({
        title: 'Custom website pricing updated',
        description: 'Live prices on the public Pricing page have been updated.',
        variant: 'success',
      });
    },
    onError: (error) => {
      toastContext?.toast?.({
        title: 'Unable to update website prices',
        description: error?.message || 'Failed to save website plan prices.',
        variant: 'error',
      });
    },
  });

  if (!isSuperAdmin) {
    return null;
  }

  function handleSavePrices(values) {
    updateMutation.mutate({
      siteTitle: cmsItem?.siteTitle || FALLBACK_SITE_TITLE,
      metaDescription: cmsItem?.metaDescription || '',
      announcementBannerEnabled: Boolean(cmsItem?.announcementBannerEnabled),
      announcementBannerText: cmsItem?.announcementBannerText || '',
      maintenanceMode: Boolean(cmsItem?.maintenanceMode),
      ...values,
    });
  }

  const canSave = !cmsQuery.isLoading && !cmsQuery.isError && !updateMutation.isPending;

  return (
    <Card className={cn('border-brand-blue/25 bg-surface-white', className)}>
      <CardHeader className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div className="space-y-1">
          <div className="flex flex-wrap items-center gap-2">
            <CardTitle className="flex items-center gap-2 text-lg text-navy-950">
              <IndianRupee className="h-4 w-4 text-brand-blue" aria-hidden="true" />
              <span>Custom Website Plan Pricing</span>
            </CardTitle>
            <Badge variant="info">Super Admin Only</Badge>
          </div>
          <CardDescription>
            Update the public pricing shown for the Basic, Standard, Premium, and Enterprise custom
            website plans.
          </CardDescription>
        </div>

        <Button asChild variant="outline" size="md" className="shrink-0">
          <Link to="/pricing" target="_blank" rel="noreferrer">
            <span>View Public Pricing</span>
            <ArrowUpRight className="ml-1.5 h-3.5 w-3.5" aria-hidden="true" />
          </Link>
        </Button>
      </CardHeader>

      <CardContent className="space-y-4">
        {cmsQuery.isError ? (
          <Alert
            variant="error"
            title="Unable to load current website prices"
            action={
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => cmsQuery.refetch()}
              >
                <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Retry</span>
              </Button>
            }
          >
            {cmsQuery.error?.message || 'Failed to read CMS settings.'}
          </Alert>
        ) : null}

        {updateMutation.isError ? (
          <Alert variant="error" title="Unable to update website prices">
            {updateMutation.error?.message || 'Failed to save website plan prices.'}
          </Alert>
        ) : null}

        <form onSubmit={form.handleSubmit(handleSavePrices)} className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {PLAN_PRICE_FIELDS.map((field) => (
              <FormField
                key={field.name}
                id={field.id}
                label={field.label}
                required
                error={form.formState.errors[field.name]?.message}
              >
                <Input
                  {...form.register(field.name)}
                  placeholder={field.placeholder}
                  disabled={!canSave}
                />
              </FormField>
            ))}
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-surface-border pt-4">
            <p className="text-xs text-ink-muted">
              Accepts formatted price labels (for example <code>₹2,999</code> or{' '}
              <code>₹24,999+</code>). Changes take effect immediately on <code>/pricing</code>.
            </p>
            <Button type="submit" disabled={!canSave}>
              {updateMutation.isPending ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" aria-hidden="true" />
                  Saving Prices...
                </>
              ) : (
                <>
                  <Save className="mr-2 h-4 w-4" aria-hidden="true" />
                  Save Website Prices
                </>
              )}
            </Button>
          </div>
        </form>
      </CardContent>
    </Card>
  );
}
