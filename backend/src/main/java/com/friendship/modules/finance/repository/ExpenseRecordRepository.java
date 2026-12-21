package com.friendship.modules.finance.repository;

import com.friendship.modules.finance.entity.ExpenseRecord;
import jakarta.persistence.LockModeType;
import java.time.LocalDate;
import java.util.List;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface ExpenseRecordRepository extends JpaRepository<ExpenseRecord, Long> {

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("select e from ExpenseRecord e where e.id = :id")
    Optional<ExpenseRecord> findLockedById(@Param("id") Long id);

    Optional<ExpenseRecord> findByLegacyExpenseId(Long legacyExpenseId);

    List<ExpenseRecord> findAllByOrderByExpenseDateDescIdDesc();

    List<ExpenseRecord> findByExpenseDateBetweenOrderByExpenseDateDescIdDesc(LocalDate fromDate, LocalDate toDate);

    List<ExpenseRecord> findByNextRenewalDateNotNullOrderByNextRenewalDateAsc();
}
