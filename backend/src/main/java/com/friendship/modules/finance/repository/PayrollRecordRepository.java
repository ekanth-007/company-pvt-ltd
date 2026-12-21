package com.friendship.modules.finance.repository;

import com.friendship.modules.finance.entity.PayrollRecord;
import jakarta.persistence.LockModeType;
import java.util.List;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface PayrollRecordRepository extends JpaRepository<PayrollRecord, Long> {

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("select p from PayrollRecord p where p.id = :id")
    Optional<PayrollRecord> findLockedById(@Param("id") Long id);

    Optional<PayrollRecord> findByEmployeeIdAndPayMonth(Long employeeId, String payMonth);

    List<PayrollRecord> findAllByOrderByPayMonthDescIdDesc();

    List<PayrollRecord> findByPayMonthOrderByIdDesc(String payMonth);
}
