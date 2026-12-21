package com.friendship.modules.finance.repository;

import com.friendship.modules.finance.entity.FinancialAttachment;
import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;

public interface FinancialAttachmentRepository extends JpaRepository<FinancialAttachment, Long> {

    List<FinancialAttachment> findByEntityTypeAndEntityIdOrderByCreatedAtDesc(String entityType, Long entityId);
}
