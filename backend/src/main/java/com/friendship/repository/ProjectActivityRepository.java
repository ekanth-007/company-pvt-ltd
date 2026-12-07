package com.friendship.repository;

import com.friendship.entity.ProjectActivity;
import com.friendship.enums.VisibilityScope;
import java.util.List;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;

public interface ProjectActivityRepository extends JpaRepository<ProjectActivity, Long> {

    Page<ProjectActivity> findByProjectIdOrderByCreatedAtDescIdDesc(Long projectId, Pageable pageable);

    Page<ProjectActivity> findByProjectIdAndVisibilityScopeOrderByCreatedAtDescIdDesc(
            Long projectId,
            VisibilityScope scope,
            Pageable pageable
    );

    List<ProjectActivity> findTop20ByProjectIdAndVisibilityScopeOrderByCreatedAtDescIdDesc(
            Long projectId,
            VisibilityScope scope
    );
}
