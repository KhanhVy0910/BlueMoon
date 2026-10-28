package com.bluemoon.repo;

import com.bluemoon.domain.Invoice;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface InvoiceRepository extends JpaRepository<Invoice, Long> {
    Optional<Invoice> findByCode(String code);
    boolean existsByCode(String code);
    Optional<Invoice> findByApartmentIdAndPeriodId(Long apartmentId, Long periodId);
    List<Invoice> findByApartmentIdOrderByIssuedAtDesc(Long apartmentId);
    List<Invoice> findByPeriodId(Long periodId);
}
