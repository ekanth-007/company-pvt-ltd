package com.friendship.modules.finance.repository;

import com.friendship.modules.finance.entity.ExpenseCategoryEntity;
import java.util.List;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;

public interface ExpenseCategoryRepository extends JpaRepository<ExpenseCategoryEntity, Long> {

    Optional<ExpenseCategoryEntity> findByCodeIgnoreCase(String code);

    List<ExpenseCategoryEntity> findByActiveTrueOrderByIdAsc();
}
