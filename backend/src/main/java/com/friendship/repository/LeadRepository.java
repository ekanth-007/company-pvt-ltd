package com.friendship.repository;

import com.friendship.entity.Lead;
import com.friendship.enums.LeadStatus;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.JpaSpecificationExecutor;

public interface LeadRepository extends JpaRepository<Lead, Long>, JpaSpecificationExecutor<Lead> {

    Optional<Lead> findByIdAndDeletedAtIsNull(Long id);

    long countByDeletedAtIsNull();

    long countByStatusAndDeletedAtIsNull(LeadStatus status);
}
