package com.friendship.repository;

import com.friendship.entity.ClientFeedback;
import com.friendship.enums.ClientFeedbackStatus;
import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;

public interface ClientFeedbackRepository extends JpaRepository<ClientFeedback, Long> {

    List<ClientFeedback> findByProjectIdOrderByCreatedAtDescIdDesc(Long projectId);

    List<ClientFeedback> findByOrganizationIdOrderByCreatedAtDescIdDesc(Long organizationId);

    List<ClientFeedback> findByStatusOrderByCreatedAtDescIdDesc(ClientFeedbackStatus status);
}
