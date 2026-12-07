package com.friendship.repository;

import com.friendship.entity.Contact;
import java.util.List;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.JpaSpecificationExecutor;

public interface ContactRepository extends JpaRepository<Contact, Long>, JpaSpecificationExecutor<Contact> {

    Optional<Contact> findByIdAndDeletedAtIsNull(Long id);

    Optional<Contact> findFirstByEmailIgnoreCaseAndDeletedAtIsNull(String email);

    List<Contact> findByOrganizationIdAndDeletedAtIsNullOrderByCreatedAtDesc(Long organizationId);

    long countByDeletedAtIsNull();
}
