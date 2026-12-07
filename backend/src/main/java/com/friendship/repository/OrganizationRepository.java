package com.friendship.repository;

import com.friendship.entity.Organization;
import java.util.List;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.JpaSpecificationExecutor;
import org.springframework.data.jpa.repository.Query;

public interface OrganizationRepository extends JpaRepository<Organization, Long>, JpaSpecificationExecutor<Organization> {

    Optional<Organization> findByIdAndDeletedAtIsNull(Long id);

    Optional<Organization> findFirstByNameIgnoreCaseAndDeletedAtIsNull(String name);

    long countByDeletedAtIsNull();

    @Query("SELECT DISTINCT o.industry FROM Organization o WHERE o.deletedAt IS NULL AND o.industry IS NOT NULL ORDER BY o.industry ASC")
    List<String> findDistinctIndustries();
}
