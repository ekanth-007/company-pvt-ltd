package com.friendship.repository;

import com.friendship.entity.TicketMessage;
import com.friendship.enums.VisibilityScope;
import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;

public interface TicketMessageRepository extends JpaRepository<TicketMessage, Long> {

    List<TicketMessage> findByTicketIdOrderByCreatedAtAscIdAsc(Long ticketId);

    List<TicketMessage> findByTicketIdAndVisibilityOrderByCreatedAtAscIdAsc(Long ticketId, VisibilityScope visibility);
}
