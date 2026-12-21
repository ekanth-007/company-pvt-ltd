package com.friendship.repository;

import com.friendship.entity.EmployeeLateLoginPermission;
import com.friendship.enums.LateLoginApprovalStatus;
import java.time.LocalDate;
import java.util.List;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface EmployeeLateLoginPermissionRepository extends JpaRepository<EmployeeLateLoginPermission, Long> {

    List<EmployeeLateLoginPermission> findByEmployeeIdAndAttendanceDateOrderByIdDesc(
            Long employeeId, LocalDate attendanceDate);

    Optional<EmployeeLateLoginPermission> findTopByEmployeeIdAndAttendanceDateOrderByIdDesc(
            Long employeeId, LocalDate attendanceDate);

    Optional<EmployeeLateLoginPermission> findTopByEmployeeIdAndAttendanceDateAndApprovalStatusOrderByIdDesc(
            Long employeeId, LocalDate attendanceDate, LateLoginApprovalStatus approvalStatus);

    @Query("""
            SELECT p FROM EmployeeLateLoginPermission p
            JOIN FETCH p.employee e
            LEFT JOIN FETCH p.approvedByAdmin
            LEFT JOIN FETCH p.revokedByAdmin
            WHERE (:attendanceDate IS NULL OR p.attendanceDate = :attendanceDate)
              AND (:status IS NULL OR p.approvalStatus = :status)
              AND (:employeeId IS NULL OR e.id = :employeeId)
            ORDER BY p.attendanceDate DESC, p.id DESC
            """)
    List<EmployeeLateLoginPermission> searchPermissions(
            @Param("attendanceDate") LocalDate attendanceDate,
            @Param("status") LateLoginApprovalStatus status,
            @Param("employeeId") Long employeeId
    );
}
