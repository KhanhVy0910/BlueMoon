package com.bluemoon.domain;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Table;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;

@Entity
@Table(name = "invoices")
public class Invoice extends BaseEntity {
    @Column(nullable = false, unique = true)
    public String code;
    @Column(name = "apartment_id", nullable = false)
    public Long apartmentId;
    @Column(name = "period_id", nullable = false)
    public Long periodId;
    @Column(name = "issued_at", nullable = false)
    public LocalDateTime issuedAt = LocalDateTime.now();
    @Column(name = "due_date", nullable = false)
    public LocalDate dueDate;
    @Column(nullable = false)
    public String status = "DRAFT";
    @Column(name = "total_amount", nullable = false)
    public BigDecimal totalAmount = BigDecimal.ZERO;
    @Column(name = "paid_amount", nullable = false)
    public BigDecimal paidAmount = BigDecimal.ZERO;
    public String note;
}
