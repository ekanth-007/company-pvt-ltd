package com.friendship.repository;

import com.friendship.entity.ProjectStatusHistory;
import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;

public interface ProjectStatusHistoryRepository extends JpaRepository<ProjectStatusHistory, Long> {

    List<ProjectStatusHistory> findByProjectIdOrderByChangedAtDescIdDesc(Long projectId);
}
