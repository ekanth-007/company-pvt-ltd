package com.friendship.repository;

import com.friendship.entity.DeliverableApproval;
import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.JpaSpecificationExecutor;

public interface DeliverableApprovalRepository extends JpaRepository<DeliverableApproval, Long>, JpaSpecificationExecutor<DeliverableApproval> {

    boolean existsByReferenceCodeIgnoreCase(String referenceCode);

    List<DeliverableApproval> findByOrganizationIdInOrderByCreatedAtDesc(List<Long> organizationIds);

    List<DeliverableApproval> findByProjectIdOrderByCreatedAtDesc(Long projectId);
}
