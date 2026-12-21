package com.friendship.repository;

import com.friendship.entity.TaskReview;
import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;

public interface TaskReviewRepository extends JpaRepository<TaskReview, Long> {

    List<TaskReview> findByTaskIdOrderByCreatedAtDescIdDesc(Long taskId);
}
