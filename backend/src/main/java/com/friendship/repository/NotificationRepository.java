package com.friendship.repository;

import com.friendship.entity.Notification;
import com.friendship.enums.PortalScope;
import java.time.Instant;
import java.util.List;
import java.util.Optional;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.JpaSpecificationExecutor;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface NotificationRepository extends JpaRepository<Notification, Long>, JpaSpecificationExecutor<Notification> {

    Page<Notification> findByRecipientIdOrderByCreatedAtDescIdDesc(Long recipientId, Pageable pageable);

    Page<Notification> findByRecipientIdAndPortalScopeOrderByCreatedAtDescIdDesc(
            Long recipientId, PortalScope portalScope, Pageable pageable);

    Optional<Notification> findByIdAndRecipientId(Long id, Long recipientId);

    long countByRecipientIdAndReadFalse(Long recipientId);

    long countByRecipientIdAndPortalScopeAndReadFalse(Long recipientId, PortalScope portalScope);

    @Query("SELECT DISTINCT n.category FROM Notification n WHERE n.recipient.id = :recipientId ORDER BY n.category ASC")
    List<String> findDistinctCategoriesForRecipient(@Param("recipientId") Long recipientId);

    @Query("SELECT DISTINCT n.category FROM Notification n WHERE n.recipient.id = :recipientId AND n.portalScope = :scope ORDER BY n.category ASC")
    List<String> findDistinctCategoriesForRecipientAndScope(
            @Param("recipientId") Long recipientId, @Param("scope") PortalScope scope);

    @Modifying
    @Query("UPDATE Notification n SET n.read = true, n.readAt = :now WHERE n.recipient.id = :recipientId AND n.read = false")
    int markAllReadByRecipient(@Param("recipientId") Long recipientId, @Param("now") Instant now);

    @Modifying
    @Query("UPDATE Notification n SET n.read = true, n.readAt = :now WHERE n.recipient.id = :recipientId AND n.portalScope = :scope AND n.read = false")
    int markAllReadByRecipientAndScope(
            @Param("recipientId") Long recipientId, @Param("scope") PortalScope scope, @Param("now") Instant now);
}
