package com.friendship.entity;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import jakarta.persistence.Transient;
import java.time.Instant;
import java.time.LocalTime;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

@Getter
@Setter
@NoArgsConstructor
@Entity
@Table(name = "office_attendance_policies")
public class OfficeAttendancePolicy {

    @Id
    private Long id = 1L;

    @Column(name = "office_start_time", nullable = false, length = 10)
    private String officeStartTime = "10:00";

    @Column(name = "strict_cutoff_time", nullable = false, length = 10)
    private String strictCutoffTime = "10:00";

    @Column(name = "late_starts_time", nullable = false, length = 10)
    private String lateStartsTime = "10:01";

    @Column(name = "office_end_time", nullable = false, length = 10)
    private String officeEndTime = "17:00";

    @Column(nullable = false, length = 64)
    private String timezone = "Asia/Kolkata";

    @Column(name = "working_days_csv", nullable = false, length = 120)
    private String workingDaysCsv = "MONDAY,TUESDAY,WEDNESDAY,THURSDAY,FRIDAY";

    @Column(name = "holidays_csv", columnDefinition = "TEXT")
    private String holidaysCsv = "";

    @Column(name = "updated_by")
    private Long updatedBy;

    @Column(name = "updated_at", nullable = false)
    private Instant updatedAt = Instant.now();

    @Transient
    public LocalTime getLateStartsLocalTime() {
        return parseLocalTimeOr(lateStartsTime, LocalTime.of(10, 1));
    }

    @Transient
    public LocalTime getStrictCutoffLocalTime() {
        return parseLocalTimeOr(strictCutoffTime, LocalTime.of(10, 0));
    }

    private static LocalTime parseLocalTimeOr(String raw, LocalTime fallback) {
        if (raw == null || raw.isBlank()) {
            return fallback;
        }
        try {
            return LocalTime.parse(raw.trim());
        } catch (Exception ex) {
            return fallback;
        }
    }
}
