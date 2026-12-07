package com.friendship.repository;

import com.friendship.entity.ClientContact;
import java.util.List;
import java.util.Optional;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface ClientContactRepository extends JpaRepository<ClientContact, Long> {

    List<ClientContact> findByOrganizationIdOrderByPrimaryDescCreatedAtDesc(Long organizationId);

    Page<ClientContact> findByOrganizationIdOrderByPrimaryDescCreatedAtDesc(Long organizationId, Pageable pageable);

    Optional<ClientContact> findByIdAndOrganizationId(Long id, Long organizationId);

    List<ClientContact> findByUserId(Long userId);

    List<ClientContact> findByEmailIgnoreCase(String email);

    @Modifying
    @Query("UPDATE ClientContact c SET c.primary = false WHERE c.organization.id = :orgId AND c.primary = true")
    int clearPrimaryForOrganization(@Param("orgId") Long orgId);
}
