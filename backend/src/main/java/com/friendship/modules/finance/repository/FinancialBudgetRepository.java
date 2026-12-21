package com.friendship.modules.finance.repository;

import com.friendship.modules.finance.entity.FinancialBudget;
import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;

public interface FinancialBudgetRepository extends JpaRepository<FinancialBudget, Long> {

    List<FinancialBudget> findByActiveTrueOrderByPeriodKeyDescIdDesc();
}
