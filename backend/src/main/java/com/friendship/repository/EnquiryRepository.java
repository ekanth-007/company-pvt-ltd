package com.friendship.repository;

import com.friendship.entity.Enquiry;
import com.friendship.enums.EnquiryStatus;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.JpaSpecificationExecutor;

public interface EnquiryRepository extends JpaRepository<Enquiry, Long>, JpaSpecificationExecutor<Enquiry> {

    Optional<Enquiry> findByIdAndDeletedAtIsNull(Long id);

    long countByDeletedAtIsNull();

    long countByStatusAndDeletedAtIsNull(EnquiryStatus status);
}
