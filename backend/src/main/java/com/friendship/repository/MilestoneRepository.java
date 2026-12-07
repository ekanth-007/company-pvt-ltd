package com.friendship.repository;

import com.friendship.entity.Milestone;
import com.friendship.enums.VisibilityScope;
import java.util.List;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;

public interface MilestoneRepository extends JpaRepository<Milestone, Long> {

    List<Milestone> findByProjectIdOrderByDueDateAscIdAsc(Long projectId);

    List<Milestone> findByProjectIdAndVisibilityScopeOrderByDueDateAscIdAsc(Long projectId, VisibilityScope scope);

    Optional<Milestone> findByIdAndProjectId(Long id, Long projectId);
}
