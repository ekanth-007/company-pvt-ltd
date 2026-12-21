package com.friendship.modules.finance.repository;

import com.friendship.modules.finance.entity.FinancialEntry;
import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;

public interface FinancialEntryRepository extends JpaRepository<FinancialEntry, Long> {

    List<FinancialEntry> findByTransactionIdOrderByIdAsc(Long transactionId);

    List<FinancialEntry> findByAccountIdOrderByIdDesc(Long accountId);

    List<FinancialEntry> findByProjectIdOrderByIdDesc(Long projectId);
}
