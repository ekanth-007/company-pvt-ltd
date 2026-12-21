package com.friendship.modules.finance.repository;

import com.friendship.modules.finance.entity.FinancialTransaction;
import java.time.LocalDate;
import java.util.List;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;

public interface FinancialTransactionRepository extends JpaRepository<FinancialTransaction, Long> {

    Optional<FinancialTransaction> findByIdempotencyKey(String idempotencyKey);

    List<FinancialTransaction> findTop100ByOrderByTransactionDateDescIdDesc();

    List<FinancialTransaction> findByTransactionDateBetweenOrderByTransactionDateDescIdDesc(
            LocalDate fromDate, LocalDate toDate);

    List<FinancialTransaction> findByPrimaryAccountIdOrderByTransactionDateDescIdDesc(Long accountId);
}
