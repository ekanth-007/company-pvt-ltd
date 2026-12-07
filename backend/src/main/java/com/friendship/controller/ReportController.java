package com.friendship.controller;

import com.friendship.dto.response.AnalyticsResponses.AdminReportResponse;
import com.friendship.enums.ReportDomain;
import com.friendship.service.AnalyticsAndReportsService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import java.nio.charset.StandardCharsets;
import java.time.LocalDate;
import lombok.RequiredArgsConstructor;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.http.ContentDisposition;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/reports")
@RequiredArgsConstructor
@Tag(name = "Reports & Analytics", description = "Domain analytics across SALES, ENQUIRY, PROJECT, TASK, SUPPORT, and FINANCE plus CSV export")
public class ReportController {

    private final AnalyticsAndReportsService analyticsService;

    @GetMapping
    @PreAuthorize("hasAnyAuthority('*', 'reports:read')")
    @Operation(summary = "Generate server-computed domain analytics report")
    public ResponseEntity<AdminReportResponse> getReport(
            @RequestParam(defaultValue = "SALES") ReportDomain domain,
            @RequestParam(defaultValue = "30d") String dateRange,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate startDate,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate endDate
    ) {
        return ResponseEntity.ok(analyticsService.generateReport(domain, dateRange, startDate, endDate));
    }

    @GetMapping("/export")
    @PreAuthorize("hasAnyAuthority('*', 'reports:read')")
    @Operation(summary = "Export report breakdown rows as RFC-4180 CSV")
    public ResponseEntity<byte[]> exportReport(
            @RequestParam(defaultValue = "SALES") ReportDomain domain,
            @RequestParam(defaultValue = "30d") String dateRange,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate startDate,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate endDate
    ) {
        byte[] csv = analyticsService.exportReportCsv(domain, dateRange, startDate, endDate);
        String fileName = "friendship-" + domain.name().toLowerCase() + "-" + dateRange.toLowerCase() + ".csv";
        ContentDisposition disposition = ContentDisposition.attachment()
                .filename(fileName, StandardCharsets.UTF_8)
                .build();
        return ResponseEntity.ok()
                .contentType(new MediaType("text", "csv", StandardCharsets.UTF_8))
                .header(HttpHeaders.CONTENT_DISPOSITION, disposition.toString())
                .body(csv);
    }
}
