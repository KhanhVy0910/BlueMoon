package com.bluemoon.domain;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Table;

import java.math.BigDecimal;
import java.time.LocalDateTime;

@Entity
@Table(name = "payments")
public class Payment extends BaseEntity {
    @Column(nullable = false, unique = true)
    public String code;
    @Column(name = "invoice_id", nullable = false)
    public Long invoiceId;
    @Column(name = "apartment_id", nullable = false)
    public Long apartmentId;
    @Column(nullable = false)
    public BigDecimal amount;
    @Column(nullable = false)
    public String method;
    @Column(name = "paid_at", nullable = false)
    public LocalDateTime paidAt = LocalDateTime.now();
    @Column(name = "recorded_by")
    public String recordedBy;
    @Column(nullable = false)
    public String status = "CONFIRMED";
    public String note;
}
