package com.friendship.repository;

import com.friendship.entity.ProjectRequest;
import com.friendship.enums.ProjectRequestStatus;
import java.util.Collection;
import java.util.List;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.JpaSpecificationExecutor;

public interface ProjectRequestRepository
        extends JpaRepository<ProjectRequest, Long>, JpaSpecificationExecutor<ProjectRequest> {

    Page<ProjectRequest> findByOrganizationIdInOrderByCreatedAtDesc(
            Collection<Long> organizationIds, Pageable pageable);

    List<ProjectRequest> findByOrganizationIdInAndStatusOrderByCreatedAtDesc(
            Collection<Long> organizationIds, ProjectRequestStatus status);

    long countByStatus(ProjectRequestStatus status);

    long countByOrganizationIdInAndStatus(Collection<Long> organizationIds, ProjectRequestStatus status);
}
