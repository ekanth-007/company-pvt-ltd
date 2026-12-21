import { http } from '@/services/api/http';

export const ADMIN_DASHBOARD_DATE_RANGES = Object.freeze([
  { value: '7d', label: 'Last 7 days', shortLabel: '7D' },
  { value: '30d', label: 'Last 30 days', shortLabel: '30D' },
  { value: '90d', label: 'Last 90 days', shortLabel: '90D' },
  { value: 'ytd', label: 'Year to date', shortLabel: 'YTD' },
]);

export const DEFAULT_ADMIN_DASHBOARD_DATE_RANGE = '30d';

const VALID_DATE_RANGES = new Set(ADMIN_DASHBOARD_DATE_RANGES.map((item) => item.value));

const KPI_CAPABILITY_DEFINITIONS = Object.freeze([
  {
    key: 'enquiries',
    aliases: ['enquiries'],
    defaultLabel: 'Enquiries',
    to: '/admin/enquiries',
  },
  {
    key: 'leads',
    aliases: ['leads'],
    defaultLabel: 'Leads',
    to: '/admin/crm',
  },
  {
    key: 'pipelineValue',
    aliases: ['pipelineValue', 'pipeline'],
    defaultLabel: 'Pipeline Value',
    to: '/admin/opportunities',
  },
  {
    key: 'activeProjects',
    aliases: ['activeProjects', 'projects'],
    defaultLabel: 'Active Projects',
    to: '/admin/projects',
  },
  {
    key: 'pendingProjectRequests',
    aliases: ['pendingProjectRequests'],
    defaultLabel: 'Pending Project Requests',
    to: '/admin/project-requests',
  },
  {
    key: 'totalProjects',
    aliases: ['totalProjects'],
    defaultLabel: 'Total Projects',
    to: '/admin/projects',
  },
  {
    key: 'completedProjects',
    aliases: ['completedProjects'],
    defaultLabel: 'Completed Projects',
    to: '/admin/projects',
  },
  {
    key: 'totalTasks',
    aliases: ['totalTasks'],
    defaultLabel: 'Total Tasks',
    to: '/admin/tasks',
  },
  {
    key: 'pendingTasks',
    aliases: ['pendingTasks'],
    defaultLabel: 'Pending Tasks',
    to: '/admin/tasks',
  },
  {
    key: 'tasksUnderReview',
    aliases: ['tasksUnderReview'],
    defaultLabel: 'Tasks Under Review',
    to: '/admin/tasks',
  },
  {
    key: 'overdueTasks',
    aliases: ['overdueTasks'],
    defaultLabel: 'Overdue & Blocked Tasks',
    to: '/admin/tasks',
  },
  {
    key: 'completedTasks',
    aliases: ['completedTasks'],
    defaultLabel: 'Completed Tasks',
    to: '/admin/tasks',
  },
  {
    key: 'totalEmployees',
    aliases: ['totalEmployees'],
    defaultLabel: 'Active Staff & Employees',
    to: '/admin/team',
  },
  {
    key: 'totalClients',
    aliases: ['totalClients'],
    defaultLabel: 'Total Clients',
    to: '/admin/clients',
  },
  {
    key: 'totalRevenue',
    aliases: ['totalRevenue'],
    defaultLabel: 'Total Revenue',
    to: '/admin/finance',
  },
  {
    key: 'pendingPayments',
    aliases: ['pendingPayments'],
    defaultLabel: 'Pending Payments',
    to: '/admin/finance/invoices',
  },
  {
    key: 'totalExpenses',
    aliases: ['totalExpenses'],
    defaultLabel: 'Total Expenses',
    to: '/admin/finance/expenses',
  },
  {
    key: 'supportWorkload',
    aliases: ['supportWorkload', 'support'],
    defaultLabel: 'Support Workload',
    to: '/admin/support',
  },
]);

const TREND_SERIES_DEFINITIONS = Object.freeze([
  { key: 'enquiries', label: 'Enquiries', color: '#536414' },
  { key: 'leads', label: 'Leads', color: '#39742D' },
  { key: 'opportunities', label: 'Opportunities', color: '#8C9E22' },
  { key: 'projects', label: 'Active Projects', color: '#29311A' },
]);

/**
 * @typedef {Object} AdminDashboardKpi
 * @property {string} key
 * @property {string} label
 * @property {string} displayValue
 * @property {number|null} value
 * @property {string|null} currency
 * @property {string} detail
 * @property {string} deltaLabel
 * @property {'up'|'down'|'neutral'} trendDirection
 * @property {string} to
 */

/**
 * @typedef {Object} AdminDashboardTrendPoint
 * @property {string} period
 * @property {number} [enquiries]
 * @property {number} [leads]
 * @property {number} [opportunities]
 * @property {number} [projects]
 */

/**
 * @typedef {Object} AdminDashboardActivityItem
 * @property {string} id
 * @property {string} type
 * @property {string} title
 * @property {string} description
 * @property {string} actor
 * @property {string} status
 * @property {string} timestamp
 * @property {string} to
 */

/**
 * @typedef {Object} AdminDashboardData
 * @property {'7d'|'30d'|'90d'|'ytd'} dateRange
 * @property {string|null} generatedAt
 * @property {AdminDashboardKpi[]} kpis
 * @property {AdminDashboardTrendPoint[]} trends
 * @property {Array<{ key: string, label: string, color: string }>} trendSeries
 * @property {AdminDashboardActivityItem[]} recentActivity
 * @property {boolean} isEmpty
 */

export function normalizeDateRange(dateRange) {
  const normalized = String(dateRange || '')
    .trim()
    .toLowerCase();
  return VALID_DATE_RANGES.has(normalized) ? normalized : DEFAULT_ADMIN_DASHBOARD_DATE_RANGE;
}

/**
 * Read optional Admin Dashboard endpoint from Vite env.
 * Never invents or defaults to unapproved production API paths.
 */
export function getAdminDashboardConfig() {
  const endpointRaw = import.meta.env?.VITE_ADMIN_DASHBOARD_ENDPOINT;
  const endpoint = typeof endpointRaw === 'string' ? endpointRaw.trim() : '';

  return {
    endpoint,
    isConfigured: Boolean(endpoint),
  };
}

/**
 * Build structured API_CONTRACT_PENDING error when endpoint is not configured.
 */
export function createApiContractPendingError() {
  const error = new Error(
    'Admin dashboard metrics are unavailable because the backend API contract is pending (VITE_ADMIN_DASHBOARD_ENDPOINT is not configured). Configure VITE_ADMIN_DASHBOARD_ENDPOINT once the reporting contract is available.'
  );
  error.status = null;
  error.code = 'API_CONTRACT_PENDING';
  error.fieldErrors = null;
  error.isNetworkError = false;
  error.isUnauthorized = false;
  error.isForbidden = false;
  error.isSessionExpired = false;
  error.isConfigurationError = true;
  error.isContractPending = true;
  return error;
}

function toFiniteNumber(value) {
  return typeof value === 'number' && Number.isFinite(value) ? value : null;
}

function formatServerMetricValue(rawKpi) {
  if (typeof rawKpi === 'string') {
    const trimmed = rawKpi.trim();
    return { displayValue: trimmed || null, value: null, currency: null };
  }

  if (typeof rawKpi === 'number' && Number.isFinite(rawKpi)) {
    return {
      displayValue: new Intl.NumberFormat('en-US').format(rawKpi),
      value: rawKpi,
      currency: null,
    };
  }

  if (!rawKpi || typeof rawKpi !== 'object') {
    return { displayValue: null, value: null, currency: null };
  }

  const currency =
    typeof rawKpi.currency === 'string' && rawKpi.currency.trim() ? rawKpi.currency.trim() : null;
  const numericValue = toFiniteNumber(rawKpi.value);

  const explicitDisplay =
    typeof rawKpi.displayValue === 'string' && rawKpi.displayValue.trim()
      ? rawKpi.displayValue.trim()
      : typeof rawKpi.formattedValue === 'string' && rawKpi.formattedValue.trim()
        ? rawKpi.formattedValue.trim()
        : typeof rawKpi.value === 'string' && rawKpi.value.trim()
          ? rawKpi.value.trim()
          : null;

  if (explicitDisplay) {
    return { displayValue: explicitDisplay, value: numericValue, currency };
  }

  if (numericValue !== null) {
    if (currency) {
      try {
        return {
          displayValue: new Intl.NumberFormat('en-US', {
            style: 'currency',
            currency,
            maximumFractionDigits: 0,
          }).format(numericValue),
          value: numericValue,
          currency,
        };
      } catch {
        return {
          displayValue: `${currency} ${new Intl.NumberFormat('en-US').format(numericValue)}`,
          value: numericValue,
          currency,
        };
      }
    }

    return {
      displayValue: new Intl.NumberFormat('en-US').format(numericValue),
      value: numericValue,
      currency: null,
    };
  }

  return { displayValue: null, value: null, currency };
}

function normalizeKpis(rawKpis) {
  if (!rawKpis || typeof rawKpis !== 'object') {
    return [];
  }

  const normalized = [];

  for (const def of KPI_CAPABILITY_DEFINITIONS) {
    const matchedAlias = def.aliases.find(
      (alias) => rawKpis[alias] !== undefined && rawKpis[alias] !== null
    );
    if (!matchedAlias) {
      continue;
    }

    const rawEntry = rawKpis[matchedAlias];
    const formatted = formatServerMetricValue(rawEntry);
    if (!formatted.displayValue) {
      continue;
    }

    const entryObj = typeof rawEntry === 'object' && rawEntry !== null ? rawEntry : {};
    const trendDirection =
      entryObj.trendDirection === 'up' || entryObj.trendDirection === 'down'
        ? entryObj.trendDirection
        : 'neutral';

    normalized.push({
      key: def.key,
      label:
        typeof entryObj.label === 'string' && entryObj.label.trim()
          ? entryObj.label.trim()
          : def.defaultLabel,
      displayValue: formatted.displayValue,
      value: formatted.value,
      currency: formatted.currency,
      detail:
        typeof entryObj.detail === 'string'
          ? entryObj.detail
          : typeof entryObj.subtitle === 'string'
            ? entryObj.subtitle
            : '',
      deltaLabel:
        typeof entryObj.deltaLabel === 'string'
          ? entryObj.deltaLabel
          : typeof entryObj.changeLabel === 'string'
            ? entryObj.changeLabel
            : '',
      trendDirection,
      to: typeof entryObj.to === 'string' && entryObj.to.trim() ? entryObj.to.trim() : def.to,
    });
  }

  return normalized;
}

function normalizeTrends(rawTrends) {
  if (!Array.isArray(rawTrends)) {
    return { trends: [], trendSeries: [] };
  }

  const trends = rawTrends
    .filter((item) => item && typeof item === 'object')
    .map((item, idx) => {
      const point = {
        period: String(item.period || item.label || item.date || `Point ${idx + 1}`),
      };
      for (const series of TREND_SERIES_DEFINITIONS) {
        const numeric = toFiniteNumber(item[series.key]);
        if (numeric !== null) {
          point[series.key] = numeric;
        }
      }
      return point;
    });

  const trendSeries = TREND_SERIES_DEFINITIONS.filter((series) =>
    trends.some((point) => typeof point[series.key] === 'number')
  );

  return { trends, trendSeries };
}

function normalizeRecentActivity(rawActivity) {
  if (!Array.isArray(rawActivity)) {
    return [];
  }

  return rawActivity
    .filter((item) => item && typeof item === 'object')
    .map((item, idx) => ({
      id: String(item.id || `activity-${idx}`),
      type: String(item.type || 'activity'),
      title: String(item.title || item.summary || 'Activity update'),
      description: typeof item.description === 'string' ? item.description : '',
      actor:
        typeof item.actor === 'string'
          ? item.actor
          : typeof item.owner === 'string'
            ? item.owner
            : '',
      status: typeof item.status === 'string' ? item.status : '',
      timestamp:
        typeof item.timestamp === 'string'
          ? item.timestamp
          : typeof item.createdAt === 'string'
            ? item.createdAt
            : '',
      to: typeof item.to === 'string' ? item.to : '',
    }));
}

/**
 * Normalize backend payload into a capability-scoped dashboard model.
 * @param {unknown} rawPayload
 * @param {{ dateRange: string }} options
 * @returns {AdminDashboardData}
 */
export function normalizeAdminDashboardPayload(
  rawPayload,
  { dateRange = DEFAULT_ADMIN_DASHBOARD_DATE_RANGE } = {}
) {
  const payload =
    rawPayload &&
    typeof rawPayload === 'object' &&
    rawPayload.data &&
    typeof rawPayload.data === 'object' &&
    !Array.isArray(rawPayload.data)
      ? rawPayload.data
      : rawPayload && typeof rawPayload === 'object'
        ? rawPayload
        : {};

  const kpis = normalizeKpis(payload.kpis);
  const { trends, trendSeries } = normalizeTrends(
    payload.trends || payload.trendSeries || payload.series
  );
  const recentActivity = normalizeRecentActivity(payload.recentActivity || payload.activities);

  return {
    dateRange: normalizeDateRange(payload.dateRange || dateRange),
    generatedAt: typeof payload.generatedAt === 'string' ? payload.generatedAt : null,
    kpis,
    trends,
    trendSeries,
    recentActivity,
    isEmpty: kpis.length === 0 && trends.length === 0 && recentActivity.length === 0,
  };
}

/**
 * Fetch Admin Dashboard metrics from VITE_ADMIN_DASHBOARD_ENDPOINT.
 * Throws structured API_CONTRACT_PENDING when not configured.
 *
 * @param {{ dateRange?: '7d'|'30d'|'90d'|'ytd' }} [params]
 * @returns {Promise<AdminDashboardData>}
 */
export async function fetchAdminDashboardMetrics({
  dateRange = DEFAULT_ADMIN_DASHBOARD_DATE_RANGE,
} = {}) {
  const normalizedRange = normalizeDateRange(dateRange);
  const { endpoint } = getAdminDashboardConfig();

  if (!endpoint) {
    throw createApiContractPendingError();
  }

  const response = await http.get(endpoint, {
    params: { dateRange: normalizedRange },
  });
  return normalizeAdminDashboardPayload(response?.data, {
    dateRange: normalizedRange,
  });
}
