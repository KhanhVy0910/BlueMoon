package com.bluemoon.domain;

import jakarta.persistence.*;
import java.math.BigDecimal;
import java.time.LocalDateTime;

@Entity
@Table(name = "invoice_items")
public class InvoiceItem extends BaseEntity {
    @Column(name = "invoice_id", nullable = false)
    public Long invoiceId;
    @Column(name = "fee_type_id", nullable = false)
    public Long feeTypeId;
    @Column(nullable = false)
    public String description;
    @Column(nullable = false)
    public BigDecimal quantity = BigDecimal.ONE;
    @Column(nullable = false)
    public String unit;
    @Column(name = "unit_price", nullable = false)
    public BigDecimal unitPrice = BigDecimal.ZERO;
    @Column(nullable = false)
    public BigDecimal amount = BigDecimal.ZERO;
    @Column(name = "meter_reading_id")
    public Long meterReadingId;
    @Column(name = "created_at", nullable = false)
    public LocalDateTime createdAt = LocalDateTime.now();
    @Column(name = "updated_at", nullable = false)
    public LocalDateTime updatedAt = LocalDateTime.now();
}
