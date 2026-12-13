package com.bluemoon.repo;

import com.bluemoon.domain.PaymentAllocation;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface PaymentAllocationRepository extends JpaRepository<PaymentAllocation, PaymentAllocation.PaymentAllocationId> {
    List<PaymentAllocation> findByIdPaymentId(Long paymentId);
    List<PaymentAllocation> findByIdInvoiceId(Long invoiceId);
    void deleteByIdPaymentId(Long paymentId);
}
