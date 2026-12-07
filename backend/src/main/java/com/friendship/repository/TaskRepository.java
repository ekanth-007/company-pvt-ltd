package com.friendship.repository;

import com.friendship.entity.Task;
import java.util.List;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.JpaSpecificationExecutor;
import org.springframework.data.jpa.repository.Query;

public interface TaskRepository extends JpaRepository<Task, Long>, JpaSpecificationExecutor<Task> {

    Optional<Task> findByIdAndDeletedAtIsNull(Long id);

    List<Task> findByProjectIdAndDeletedAtIsNullOrderByUpdatedAtDesc(Long projectId);

    @Query("SELECT DISTINCT t.assignee.fullName FROM Task t WHERE t.deletedAt IS NULL AND t.assignee IS NOT NULL ORDER BY t.assignee.fullName ASC")
    List<String> findDistinctAssigneeNames();
}
