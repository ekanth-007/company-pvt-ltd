package com.friendship.repository;

import com.friendship.entity.EmployeeLoginAttempt;
import com.friendship.enums.LoginAttemptOutcome;
import java.time.LocalDate;
import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface EmployeeLoginAttemptRepository extends JpaRepository<EmployeeLoginAttempt, Long> {

    List<EmployeeLoginAttempt> findTop30ByUserIdOrderByAttemptedAtDesc(Long userId);

    List<EmployeeLoginAttempt> findTop30ByUserIdAndOutcomeOrderByAttemptedAtDesc(
            Long userId, LoginAttemptOutcome outcome);

    @Query("""
            SELECT l FROM EmployeeLoginAttempt l
            JOIN FETCH l.user u
            WHERE (:attendanceDate IS NULL OR l.attendanceDate = :attendanceDate)
              AND (:outcome IS NULL OR l.outcome = :outcome)
              AND (:employeeId IS NULL OR u.id = :employeeId)
            ORDER BY l.attemptedAt DESC, l.id DESC
            """)
    List<EmployeeLoginAttempt> searchAttempts(
            @Param("attendanceDate") LocalDate attendanceDate,
            @Param("outcome") LoginAttemptOutcome outcome,
            @Param("employeeId") Long employeeId
    );
}
