package com.bluemoon.domain;

import jakarta.persistence.*;
import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;

@Entity
@Table(name = "invoices")
public class Invoice extends BaseEntity {
    @Column(name = "invoice_number", nullable = false, unique = true)
    public String invoiceNumber;
    @Column(name = "apartment_id", nullable = false)
    public Long apartmentId;
    @Column(name = "billing_period_id", nullable = false)
    public Long billingPeriodId;
    @Column(name = "due_date", nullable = false)
    public LocalDate dueDate;
    @Column(nullable = false)
    public String status = "DRAFT";
    @Column(name = "total_amount", nullable = false)
    public BigDecimal totalAmount = BigDecimal.ZERO;
    public String note;
    @Column(name = "created_by")
    public Long createdBy;
    @Column(name = "issued_by")
    public Long issuedBy;
    @Column(name = "issued_at")
    public LocalDateTime issuedAt;
    @Column(name = "cancelled_by")
    public Long cancelledBy;
    @Column(name = "cancelled_at")
    public LocalDateTime cancelledAt;
    @Column(name = "cancel_reason")
    public String cancelReason;
    @Column(name = "created_at", nullable = false)
    public LocalDateTime createdAt = LocalDateTime.now();
    @Column(name = "updated_at", nullable = false)
    public LocalDateTime updatedAt = LocalDateTime.now();
}
