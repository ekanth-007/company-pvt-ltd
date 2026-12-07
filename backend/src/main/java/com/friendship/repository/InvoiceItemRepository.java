package com.friendship.repository;

import com.friendship.entity.InvoiceItem;
import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;

public interface InvoiceItemRepository extends JpaRepository<InvoiceItem, Long> {

    List<InvoiceItem> findByInvoiceIdOrderBySortOrderAscIdAsc(Long invoiceId);

    void deleteByInvoiceId(Long invoiceId);
}
