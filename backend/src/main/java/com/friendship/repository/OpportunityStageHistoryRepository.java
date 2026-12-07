package com.friendship.repository;

import com.friendship.entity.OpportunityStageHistory;
import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;

public interface OpportunityStageHistoryRepository extends JpaRepository<OpportunityStageHistory, Long> {

    List<OpportunityStageHistory> findByOpportunityIdOrderByChangedAtDescIdDesc(Long opportunityId);
}
