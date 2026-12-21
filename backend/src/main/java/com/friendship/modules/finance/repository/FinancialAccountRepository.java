package com.friendship.modules.finance.repository;

import com.friendship.modules.finance.entity.FinancialAccount;
import jakarta.persistence.LockModeType;
import java.util.List;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface FinancialAccountRepository extends JpaRepository<FinancialAccount, Long> {

    Optional<FinancialAccount> findByAccountCode(String accountCode);

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("select a from FinancialAccount a where a.id = :id")
    Optional<FinancialAccount> findLockedById(@Param("id") Long id);

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("select a from FinancialAccount a where a.id in :ids order by a.id asc")
    List<FinancialAccount> findLockedByIdsOrderByIdAsc(@Param("ids") List<Long> ids);

    List<FinancialAccount> findByActiveTrueOrderByAccountCodeAsc();

    List<FinancialAccount> findByCashAccountTrueAndActiveTrueOrderByAccountCodeAsc();
}
