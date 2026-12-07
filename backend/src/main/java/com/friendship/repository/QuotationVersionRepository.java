package com.friendship.repository;

import com.friendship.entity.QuotationVersion;
import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;

public interface QuotationVersionRepository extends JpaRepository<QuotationVersion, Long> {

    List<QuotationVersion> findByQuotationIdOrderByVersionDescIdDesc(Long quotationId);
}
