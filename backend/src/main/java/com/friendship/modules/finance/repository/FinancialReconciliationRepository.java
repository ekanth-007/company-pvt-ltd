package com.friendship.modules.finance.repository;

import com.friendship.modules.finance.entity.FinancialReconciliation;
import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;

public interface FinancialReconciliationRepository extends JpaRepository<FinancialReconciliation, Long> {

    List<FinancialReconciliation> findByAccountIdOrderByCreatedAtDesc(Long accountId);
}
