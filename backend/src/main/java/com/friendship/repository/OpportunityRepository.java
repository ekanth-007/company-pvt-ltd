package com.friendship.repository;

import com.friendship.entity.Opportunity;
import com.friendship.enums.OpportunityStage;
import java.math.BigDecimal;
import java.util.List;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.JpaSpecificationExecutor;
import org.springframework.data.jpa.repository.Query;

public interface OpportunityRepository extends JpaRepository<Opportunity, Long>, JpaSpecificationExecutor<Opportunity> {

    Optional<Opportunity> findByIdAndDeletedAtIsNull(Long id);

    List<Opportunity> findByOrganizationIdAndDeletedAtIsNullOrderByUpdatedAtDesc(Long organizationId);

    long countByDeletedAtIsNull();

    long countByStageAndDeletedAtIsNull(OpportunityStage stage);

    @Query("""
            SELECT o.currency, COALESCE(SUM(o.amount), 0)
            FROM Opportunity o
            WHERE o.deletedAt IS NULL
              AND o.amount IS NOT NULL
              AND o.stage NOT IN (com.friendship.enums.OpportunityStage.WON, com.friendship.enums.OpportunityStage.LOST)
            GROUP BY o.currency
            ORDER BY o.currency ASC
            """)
    List<Object[]> sumOpenPipelineByCurrency();

    @Query("""
            SELECT o.currency, COALESCE(SUM(o.amount), 0)
            FROM Opportunity o
            WHERE o.deletedAt IS NULL
              AND o.amount IS NOT NULL
              AND o.stage = com.friendship.enums.OpportunityStage.WON
            GROUP BY o.currency
            ORDER BY o.currency ASC
            """)
    List<Object[]> sumWonPipelineByCurrency();

    default BigDecimal zeroIfNull(BigDecimal value) {
        return value != null ? value : BigDecimal.ZERO;
    }
}
