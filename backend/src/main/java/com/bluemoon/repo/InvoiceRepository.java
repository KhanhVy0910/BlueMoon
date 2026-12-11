package com.bluemoon.repo;

import com.bluemoon.domain.Invoice;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface InvoiceRepository extends JpaRepository<Invoice, Long> {
    Optional<Invoice> findByInvoiceNumber(String invoiceNumber);
    Optional<Invoice> findByApartmentIdAndBillingPeriodId(Long apartmentId, Long billingPeriodId);
    boolean existsByApartmentIdAndBillingPeriodId(Long apartmentId, Long billingPeriodId);
    List<Invoice> findByBillingPeriodId(Long billingPeriodId);
    List<Invoice> findByApartmentIdOrderByCreatedAtDesc(Long apartmentId);
    List<Invoice> findAllByOrderByCreatedAtDesc();
    List<Invoice> findByStatus(String status);
}
