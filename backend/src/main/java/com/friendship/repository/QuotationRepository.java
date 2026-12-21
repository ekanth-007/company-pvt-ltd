package com.friendship.repository;

import com.friendship.entity.Quotation;
import java.util.List;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.JpaSpecificationExecutor;

public interface QuotationRepository extends JpaRepository<Quotation, Long>, JpaSpecificationExecutor<Quotation> {

    Optional<Quotation> findByIdAndDeletedAtIsNull(Long id);

    List<Quotation> findByOrganizationIdAndDeletedAtIsNullOrderByUpdatedAtDesc(Long organizationId);

    List<Quotation> findByOrganizationId(Long organizationId);
}
