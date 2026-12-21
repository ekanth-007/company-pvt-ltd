import { http } from '@/services/api/http';
import {
  parseFilenameFromDisposition,
  triggerBlobDownload,
} from '@/services/api/download';

export const API_CONTRACT_PENDING_CODE = 'API_CONTRACT_PENDING';

export const REPORT_DOMAINS = Object.freeze([
  {
    id: 'SALES',
    label: 'Sales',
    title: 'Sales & Quotations Report',
    description:
      'Server-sourced quotation pipeline, win progression, and commercial conversion metrics.',
    defaultChartType: 'area',
  },
  {
    id: 'ENQUIRY',
    label: 'Enquiry',
    title: 'Inbound Enquiry Report',
    description:
      'Inbound website and direct enquiry volume, triage turnaround, and lead qualification rates.',
    defaultChartType: 'area',
  },
  {
    id: 'PROJECT',
    label: 'Project',
    title: 'Project Delivery Report',
    description: 'Active engagements, milestone completion pace, and delivery health indicators.',
    defaultChartType: 'bar',
  },
  {
    id: 'TASK',
    label: 'Task',
    title: 'Task Throughput Report',
    description: 'Task completion velocity, review queue volume, and blocked/overdue counts.',
    defaultChartType: 'bar',
  },
  {
    id: 'SUPPORT',
    label: 'Support',
    title: 'Support Operations Report',
    description: 'Ticket intake, open backlog, escalation volume, and SLA response adherence.',
    defaultChartType: 'bar',
  },
  {
    id: 'FINANCE',
    label: 'Finance',
    title: 'Finance & Billing Report',
    description:
      'Backend-calculated invoiced totals, collected payments, and outstanding receivables.',
    defaultChartType: 'area',
  },
]);

export const REPORT_DATE_RANGES = Object.freeze([
  { value: '7d', label: 'Last 7 days' },
  { value: '30d', label: 'Last 30 days' },
  { value: '90d', label: 'Last 90 days' },
  { value: 'ytd', label: 'Year to date' },
  { value: 'custom', label: 'Custom range' },
]);

export const DEFAULT_REPORT_DOMAIN = 'SALES';
export const DEFAULT_REPORT_DATE_RANGE = '30d';

const VALID_DOMAINS = new Set(REPORT_DOMAINS.map((item) => item.id));
const VALID_DATE_RANGES = new Set(REPORT_DATE_RANGES.map((item) => item.value));

function readEnvValue(key) {
  const value = import.meta.env?.[key];
  return typeof value === 'string' ? value.trim().replace(/\/+$/, '') : '';
}

/**
 * Inspect configured Reports endpoint.
 * Never invents hardcoded production API paths.
 */
export function getReportsConfig() {
  const reportsEndpoint = readEnvValue('VITE_REPORTS_ENDPOINT');

  return {
    reportsEndpoint,
    isConfigured: Boolean(reportsEndpoint),
    hasReportsContract: Boolean(reportsEndpoint),
  };
}

export function normalizeReportDomain(domain) {
  const normalized = String(domain || '')
    .trim()
    .toUpperCase();
  return VALID_DOMAINS.has(normalized) ? normalized : DEFAULT_REPORT_DOMAIN;
}

export function normalizeReportDateRange(dateRange) {
  const normalized = String(dateRange || '')
    .trim()
    .toLowerCase();
  return VALID_DATE_RANGES.has(normalized) ? normalized : DEFAULT_REPORT_DATE_RANGE;
}

export function createApiContractPendingError(
  operation = 'Reports & Analytics',
  envVarName = 'VITE_REPORTS_ENDPOINT'
) {
  const error = new Error(
    `${operation} is unavailable because the backend API contract is pending (${envVarName} is not configured). Configure ${envVarName} when the endpoint is ready.`
  );
  error.status = null;
  error.code = API_CONTRACT_PENDING_CODE;
  error.fieldErrors = null;
  error.isNetworkError = false;
  error.isUnauthorized = false;
  error.isForbidden = false;
  error.isSessionExpired = false;
  error.isConfigurationError = true;
  error.isContractPending = true;
  return error;
}

function createExportDisabledError(reason) {
  const error = new Error(
    reason || 'Report export is not enabled for this dataset by backend capabilities.'
  );
  error.status = 403;
  error.code = 'EXPORT_UNAVAILABLE';
  error.fieldErrors = null;
  error.isNetworkError = false;
  error.isUnauthorized = false;
  error.isForbidden = true;
  error.isSessionExpired = false;
  return error;
}

const SERIES_COLORS = ['#1769AA', '#18B6D9', '#16A6A0', '#123B63'];

function buildSourcePeriodLabel(dateRange, startDate, endDate) {
  if (dateRange === 'custom' && startDate && endDate) {
    return `${startDate} to ${endDate}`;
  }
  const found = REPORT_DATE_RANGES.find((item) => item.value === dateRange);
  return found ? found.label : 'Last 30 days';
}

function normalizeSourcePeriod(rawPeriod, dateRange, startDate, endDate) {
  if (typeof rawPeriod === 'string' && rawPeriod.trim()) {
    return {
      label: rawPeriod.trim(),
      startDate: startDate || null,
      endDate: endDate || null,
    };
  }
  if (rawPeriod && typeof rawPeriod === 'object') {
    return {
      label:
        typeof rawPeriod.label === 'string' && rawPeriod.label.trim()
          ? rawPeriod.label.trim()
          : buildSourcePeriodLabel(
              dateRange,
              rawPeriod.startDate || startDate,
              rawPeriod.endDate || endDate
            ),
      startDate: typeof rawPeriod.startDate === 'string' ? rawPeriod.startDate : startDate || null,
      endDate: typeof rawPeriod.endDate === 'string' ? rawPeriod.endDate : endDate || null,
    };
  }
  return {
    label: buildSourcePeriodLabel(dateRange, startDate, endDate),
    startDate: startDate || null,
    endDate: endDate || null,
  };
}

function normalizeSummaryMetrics(rawMetrics) {
  if (!Array.isArray(rawMetrics)) return [];
  return rawMetrics
    .filter((item) => item && typeof item === 'object')
    .map((item, index) => {
      const displayValue =
        typeof item.displayValue === 'string' && item.displayValue.trim()
          ? item.displayValue.trim()
          : typeof item.formattedValue === 'string' && item.formattedValue.trim()
            ? item.formattedValue.trim()
            : typeof item.value === 'number' && Number.isFinite(item.value)
              ? new Intl.NumberFormat('en-IN').format(item.value)
              : typeof item.value === 'string' && item.value.trim()
                ? item.value.trim()
                : '—';

      return {
        key: String(item.key || `metric-${index}`),
        label: String(item.label || `Metric ${index + 1}`),
        displayValue,
        detail: typeof item.detail === 'string' ? item.detail : '',
        deltaLabel: typeof item.deltaLabel === 'string' ? item.deltaLabel : '',
        trendDirection:
          item.trendDirection === 'up' || item.trendDirection === 'down'
            ? item.trendDirection
            : 'neutral',
      };
    });
}

function normalizeChartSeries(rawSeries, rawChartData) {
  const chartData = Array.isArray(rawChartData)
    ? rawChartData
        .filter((item) => item && typeof item === 'object')
        .map((item, idx) => ({
          ...item,
          period: String(item.period || item.label || item.date || `Period ${idx + 1}`),
        }))
    : [];

  let series = [];
  if (Array.isArray(rawSeries) && rawSeries.length > 0) {
    series = rawSeries
      .filter((item) => item && typeof item === 'object' && item.key)
      .map((item, idx) => ({
        key: String(item.key),
        label: String(item.label || item.key),
        color:
          typeof item.color === 'string' && item.color.trim()
            ? item.color.trim()
            : SERIES_COLORS[idx % SERIES_COLORS.length],
      }));
  } else if (chartData.length > 0) {
    const sampleKeys = Object.keys(chartData[0]).filter(
      (k) => k !== 'period' && k !== 'label' && k !== 'date' && typeof chartData[0][k] === 'number'
    );
    series = sampleKeys.map((key, idx) => ({
      key,
      label: key,
      color: SERIES_COLORS[idx % SERIES_COLORS.length],
    }));
  }

  return { chartData, series };
}

function normalizeTable(rawColumns, rawRows) {
  const tableRows = Array.isArray(rawRows)
    ? rawRows.filter((row) => row && typeof row === 'object')
    : [];

  let tableColumns = [];
  if (Array.isArray(rawColumns) && rawColumns.length > 0) {
    tableColumns = rawColumns
      .filter((col) => col && typeof col === 'object' && col.key)
      .map((col) => ({
        key: String(col.key),
        header: String(col.header || col.label || col.key),
      }));
  } else if (tableRows.length > 0) {
    tableColumns = Object.keys(tableRows[0])
      .filter((key) => key !== 'id')
      .map((key) => ({
        key,
        header: key,
      }));
  }

  return { tableColumns, tableRows };
}

function buildAccessibleSummary(domainMeta, sourcePeriod, chartData, series) {
  if (!chartData.length || !series.length) {
    return `${domainMeta.title} for ${sourcePeriod.label}. No chart intervals returned by server.`;
  }
  const latest = chartData[chartData.length - 1];
  const latestValues = series
    .map((s) => (typeof latest[s.key] === 'number' ? `${s.label}: ${latest[s.key]}` : null))
    .filter(Boolean)
    .join(', ');

  return `${domainMeta.title} covering ${sourcePeriod.label} across ${chartData.length} intervals. Latest (${latest.period}): ${latestValues}.`;
}

/**
 * Normalize backend report payload into UI-ready model.
 * Strictly preserves server-returned metrics and capability flags.
 */
export function normalizeReportPayload(
  rawPayload,
  {
    domain = DEFAULT_REPORT_DOMAIN,
    dateRange = DEFAULT_REPORT_DATE_RANGE,
    startDate = '',
    endDate = '',
  } = {}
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

  const normalizedDomain = normalizeReportDomain(payload.domain || domain);
  const normalizedRange = normalizeReportDateRange(payload.dateRange || dateRange);
  const domainMeta = REPORT_DOMAINS.find((d) => d.id === normalizedDomain) || REPORT_DOMAINS[0];

  const sourcePeriod = normalizeSourcePeriod(
    payload.sourcePeriod,
    normalizedRange,
    startDate,
    endDate
  );

  const generatedAt =
    typeof payload.generatedAt === 'string' && payload.generatedAt.trim()
      ? payload.generatedAt.trim()
      : null;
  const refreshedAt =
    typeof payload.refreshedAt === 'string' && payload.refreshedAt.trim()
      ? payload.refreshedAt.trim()
      : generatedAt;

  const summaryMetrics = normalizeSummaryMetrics(payload.summaryMetrics || payload.metrics);
  const { chartData, series } = normalizeChartSeries(
    payload.series || payload.chartSeries,
    payload.chartData || payload.trends
  );
  const { tableColumns, tableRows } = normalizeTable(payload.tableColumns, payload.tableRows);

  const canExport = payload.capabilities?.canExport === true;
  const exportFormats = Array.isArray(payload.capabilities?.exportFormats)
    ? payload.capabilities.exportFormats.map((f) => String(f).trim().toUpperCase()).filter(Boolean)
    : canExport
      ? ['CSV']
      : [];
  const exportDisabledReason =
    typeof payload.capabilities?.exportDisabledReason === 'string'
      ? payload.capabilities.exportDisabledReason.trim()
      : '';

  const chartType =
    payload.chartType === 'bar' || payload.chartType === 'area'
      ? payload.chartType
      : domainMeta.defaultChartType;

  const accessibleSummary =
    typeof payload.accessibleSummary === 'string' && payload.accessibleSummary.trim()
      ? payload.accessibleSummary.trim()
      : buildAccessibleSummary(domainMeta, sourcePeriod, chartData, series);

  return {
    domain: normalizedDomain,
    domainTitle: domainMeta.title,
    domainDescription: domainMeta.description,
    dateRange: normalizedRange,
    sourcePeriod,
    generatedAt,
    refreshedAt,
    chartType,
    summaryMetrics,
    series,
    chartData,
    tableColumns,
    tableRows,
    accessibleSummary,
    capabilities: {
      canExport,
      exportFormats,
      exportDisabledReason,
    },
    isEmpty: summaryMetrics.length === 0 && chartData.length === 0 && tableRows.length === 0,
  };
}

/**
 * Fetch Admin Report dataset for the selected domain and date range.
 * Returns normalized server-sourced report or throws API_CONTRACT_PENDING when unconfigured.
 */
export async function fetchAdminReport({
  domain = DEFAULT_REPORT_DOMAIN,
  dateRange = DEFAULT_REPORT_DATE_RANGE,
  startDate = '',
  endDate = '',
} = {}) {
  const normalizedDomain = normalizeReportDomain(domain);
  const normalizedRange = normalizeReportDateRange(dateRange);
  const { reportsEndpoint } = getReportsConfig();

  if (!reportsEndpoint) {
    throw createApiContractPendingError('Reports & Analytics', 'VITE_REPORTS_ENDPOINT');
  }

  const response = await http.get(reportsEndpoint, {
    params: {
      domain: normalizedDomain,
      dateRange: normalizedRange,
      startDate: normalizedRange === 'custom' && startDate ? startDate : undefined,
      endDate: normalizedRange === 'custom' && endDate ? endDate : undefined,
    },
  });
  return normalizeReportPayload(response?.data, {
    domain: normalizedDomain,
    dateRange: normalizedRange,
    startDate,
    endDate,
  });
}

/**
 * Trigger backend-authorized report export.
 * Enforces capability gating (`canExport === true`) before calling backend.
 */
export async function exportAdminReport({
  domain = DEFAULT_REPORT_DOMAIN,
  dateRange = DEFAULT_REPORT_DATE_RANGE,
  startDate = '',
  endDate = '',
  format = 'CSV',
  capabilities = {},
} = {}) {
  if (capabilities?.canExport !== true) {
    throw createExportDisabledError(capabilities?.exportDisabledReason);
  }

  const normalizedDomain = normalizeReportDomain(domain);
  const normalizedRange = normalizeReportDateRange(dateRange);
  const normalizedFormat = String(format || 'CSV')
    .trim()
    .toUpperCase();
  const { reportsEndpoint } = getReportsConfig();

  if (!reportsEndpoint) {
    throw createApiContractPendingError('Report Export', 'VITE_REPORTS_ENDPOINT');
  }

  const fallbackName = `friendship-${normalizedDomain.toLowerCase()}-${normalizedRange}.${normalizedFormat.toLowerCase()}`;
  const response = await http.get(`${reportsEndpoint}/export`, {
    params: {
      domain: normalizedDomain,
      dateRange: normalizedRange,
      startDate: normalizedRange === 'custom' && startDate ? startDate : undefined,
      endDate: normalizedRange === 'custom' && endDate ? endDate : undefined,
      format: normalizedFormat,
    },
    responseType: 'blob',
  });
  const disposition =
    response?.headers?.['content-disposition'] || response?.headers?.['Content-Disposition'];
  const payload = response?.data;

  if (payload instanceof Blob || typeof payload === 'string') {
    const fileName = parseFilenameFromDisposition(disposition, fallbackName);
    triggerBlobDownload(payload, fileName);
    return {
      fileName,
      downloadUrl: null,
      format: normalizedFormat,
    };
  }

  const data = payload && typeof payload === 'object' ? payload : {};
  return {
    fileName:
      typeof data.fileName === 'string' && data.fileName.trim()
        ? data.fileName.trim()
        : fallbackName,
    downloadUrl: typeof data.downloadUrl === 'string' ? data.downloadUrl : null,
    format: normalizedFormat,
  };
}
