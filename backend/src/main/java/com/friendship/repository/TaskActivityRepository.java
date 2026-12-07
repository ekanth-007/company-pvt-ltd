package com.friendship.repository;

import com.friendship.entity.TaskActivity;
import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;

public interface TaskActivityRepository extends JpaRepository<TaskActivity, Long> {

    List<TaskActivity> findByTaskIdOrderByCreatedAtDescIdDesc(Long taskId);
}
