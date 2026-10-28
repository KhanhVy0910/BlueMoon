package com.bluemoon.repo;

import com.bluemoon.domain.Payment;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface PaymentRepository extends JpaRepository<Payment, Long> {
    List<Payment> findByInvoiceIdOrderByPaidAtDesc(Long invoiceId);
    List<Payment> findByApartmentIdOrderByPaidAtDesc(Long apartmentId);
    Optional<Payment> findByCode(String code);
    boolean existsByCode(String code);
}
