package com.friendship.repository;

import com.friendship.entity.CrmActivity;
import com.friendship.enums.CrmEntityType;
import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.JpaSpecificationExecutor;

public interface CrmActivityRepository extends JpaRepository<CrmActivity, Long>, JpaSpecificationExecutor<CrmActivity> {

    List<CrmActivity> findTop10ByEntityTypeAndEntityIdOrderByOccurredAtDesc(CrmEntityType entityType, Long entityId);
}
