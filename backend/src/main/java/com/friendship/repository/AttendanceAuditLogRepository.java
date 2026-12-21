package com.friendship.repository;

import com.friendship.entity.AttendanceAuditLog;
import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;

public interface AttendanceAuditLogRepository extends JpaRepository<AttendanceAuditLog, Long> {

    List<AttendanceAuditLog> findTop100ByOrderByCreatedAtDesc();

    List<AttendanceAuditLog> findByEmployeeIdOrderByCreatedAtDesc(Long employeeId);
}
