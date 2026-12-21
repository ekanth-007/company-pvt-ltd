package com.friendship.repository;

import com.friendship.entity.DocumentRecord;
import com.friendship.enums.VisibilityScope;
import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.JpaSpecificationExecutor;

public interface DocumentRecordRepository extends JpaRepository<DocumentRecord, Long>, JpaSpecificationExecutor<DocumentRecord> {

    List<DocumentRecord> findByProjectIdOrderByCreatedAtDesc(Long projectId);

    List<DocumentRecord> findByProjectIdAndVisibilityScopeOrderByCreatedAtDesc(Long projectId, VisibilityScope scope);

    List<DocumentRecord> findByOrganizationIdAndVisibilityScopeOrderByCreatedAtDesc(Long organizationId, VisibilityScope scope);

    List<DocumentRecord> findByProjectRequestIdOrderByCreatedAtDesc(Long projectRequestId);
}
