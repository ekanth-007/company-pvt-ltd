package com.friendship.repository;

import com.friendship.entity.AttendanceRecord;
import java.time.LocalDate;
import java.util.List;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface AttendanceRecordRepository extends JpaRepository<AttendanceRecord, Long> {

    Optional<AttendanceRecord> findByUserIdAndWorkDate(Long userId, LocalDate workDate);

    List<AttendanceRecord> findTop30ByUserIdOrderByWorkDateDesc(Long userId);

    List<AttendanceRecord> findByWorkDateOrderByCheckInAtAsc(LocalDate workDate);

    List<AttendanceRecord> findByUserIdAndWorkDateBetweenOrderByWorkDateDesc(
            Long userId, LocalDate fromDate, LocalDate toDate);

    @Query("""
            SELECT a FROM AttendanceRecord a
            JOIN FETCH a.user u
            WHERE (:employeeId IS NULL OR u.id = :employeeId)
              AND (:fromDate IS NULL OR a.workDate >= :fromDate)
              AND (:toDate IS NULL OR a.workDate <= :toDate)
              AND (:search IS NULL
                   OR LOWER(u.fullName) LIKE LOWER(CONCAT('%', :search, '%'))
                   OR LOWER(u.email) LIKE LOWER(CONCAT('%', :search, '%')))
            ORDER BY a.workDate DESC, a.id DESC
            """)
    List<AttendanceRecord> searchAttendanceHistory(
            @Param("employeeId") Long employeeId,
            @Param("fromDate") LocalDate fromDate,
            @Param("toDate") LocalDate toDate,
            @Param("search") String search
    );
}
