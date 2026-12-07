package com.friendship.repository;

import com.friendship.entity.SupportTicket;
import com.friendship.enums.PriorityLevel;
import com.friendship.enums.SupportStatus;
import java.util.List;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.JpaSpecificationExecutor;

public interface SupportTicketRepository extends JpaRepository<SupportTicket, Long>, JpaSpecificationExecutor<SupportTicket> {

    boolean existsByTicketNumberIgnoreCase(String ticketNumber);

    Optional<SupportTicket> findByTicketNumberIgnoreCase(String ticketNumber);

    List<SupportTicket> findByOrganizationIdInOrderByUpdatedAtDesc(List<Long> organizationIds);

    long countByStatus(SupportStatus status);

    long countByPriority(PriorityLevel priority);

    long countByAssigneeIsNull();
}
