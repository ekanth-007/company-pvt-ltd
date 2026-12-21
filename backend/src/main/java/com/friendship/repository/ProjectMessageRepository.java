package com.friendship.repository;

import com.friendship.entity.ProjectMessage;
import com.friendship.enums.VisibilityScope;
import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;

public interface ProjectMessageRepository extends JpaRepository<ProjectMessage, Long> {

    List<ProjectMessage> findByProjectIdOrderByCreatedAtAscIdAsc(Long projectId);

    List<ProjectMessage> findByProjectIdAndVisibilityScopeOrderByCreatedAtAscIdAsc(
            Long projectId, VisibilityScope visibilityScope);
}
