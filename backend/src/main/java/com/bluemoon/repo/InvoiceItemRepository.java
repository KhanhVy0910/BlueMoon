package com.bluemoon.repo;

import com.bluemoon.domain.InvoiceItem;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface InvoiceItemRepository extends JpaRepository<InvoiceItem, Long> {
    List<InvoiceItem> findByInvoiceId(Long invoiceId);
    boolean existsByMeterReadingId(Long meterReadingId);
    void deleteByInvoiceId(Long invoiceId);
}
