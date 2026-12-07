package com.friendship.dto.response;

import java.time.Instant;
import java.util.List;
import java.util.Map;

public final class AnalyticsResponses {

    private AnalyticsResponses() {
    }

    public record SourcePeriodDto(
            String label,
            String startDate,
            String endDate
    ) {
    }

    public record ReportMetricDto(
            String key,
            String label,
            String displayValue,
            String detail,
            String deltaLabel,
            String trendDirection
    ) {
    }

    public record ReportSeriesDto(
            String key,
            String label,
            String color
    ) {
    }

    public record ReportColumnDto(
            String key,
            String header
    ) {
    }

    public record AdminReportResponse(
            String domain,
            String dateRange,
            SourcePeriodDto sourcePeriod,
            Instant generatedAt,
            Instant refreshedAt,
            String chartType,
            List<ReportMetricDto> summaryMetrics,
            List<ReportSeriesDto> series,
            List<Map<String, Object>> chartData,
            List<ReportColumnDto> tableColumns,
            List<Map<String, Object>> tableRows,
            Map<String, Object> capabilities
    ) {
    }

    public record DashboardKpiEntry(
            String label,
            Object value,
            String displayValue,
            String currency,
            String detail,
            String deltaLabel,
            String trendDirection,
            String to
    ) {
    }

    public record DashboardActivityItem(
            String id,
            String type,
            String title,
            String description,
            String actor,
            String status,
            Instant timestamp,
            String to
    ) {
    }

    public record AdminDashboardResponse(
            String dateRange,
            Instant generatedAt,
            Map<String, DashboardKpiEntry> kpis,
            List<Map<String, Object>> trends,
            List<DashboardActivityItem> recentActivity
    ) {
    }
}
