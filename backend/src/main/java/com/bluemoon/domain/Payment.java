package com.bluemoon.domain;

import jakarta.persistence.*;
import java.math.BigDecimal;
import java.time.LocalDateTime;

@Entity
@Table(name = "payments")
public class Payment extends BaseEntity {
    @Column(name = "payment_number", nullable = false, unique = true)
    public String paymentNumber;
    @Column(name = "payment_method", nullable = false)
    public String paymentMethod;
    @Column(nullable = false)
    public BigDecimal amount;
    @Column(nullable = false)
    public String status = "PENDING";
    @Column(name = "transaction_ref", unique = true)
    public String transactionRef;
    @Column(name = "paid_at")
    public LocalDateTime paidAt;
    @Column(name = "created_by")
    public Long createdBy;
    @Column(name = "confirmed_by")
    public Long confirmedBy;
    @Column(name = "confirmed_at")
    public LocalDateTime confirmedAt;
    public String note;
    @Column(name = "created_at", nullable = false)
    public LocalDateTime createdAt = LocalDateTime.now();
    @Column(name = "updated_at", nullable = false)
    public LocalDateTime updatedAt = LocalDateTime.now();
}
