package com.friendship.modules.finance.repository;

import com.friendship.modules.finance.entity.FinancialAuditLog;
import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;

public interface FinancialAuditLogRepository extends JpaRepository<FinancialAuditLog, Long> {

    List<FinancialAuditLog> findTop200ByOrderByCreatedAtDescIdDesc();
}
