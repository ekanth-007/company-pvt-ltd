package com.friendship.service;

import com.friendship.dto.response.AnalyticsResponses.AdminDashboardResponse;
import com.friendship.dto.response.AnalyticsResponses.AdminReportResponse;
import com.friendship.enums.ReportDomain;
import java.time.LocalDate;

public interface AnalyticsAndReportsService {

    AdminDashboardResponse getAdminDashboard(String dateRange);

    AdminReportResponse generateReport(
            ReportDomain domain,
            String dateRange,
            LocalDate startDate,
            LocalDate endDate
    );

    byte[] exportReportCsv(
            ReportDomain domain,
            String dateRange,
            LocalDate startDate,
            LocalDate endDate
    );
}
