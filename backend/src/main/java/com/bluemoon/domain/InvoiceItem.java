package com.bluemoon.domain;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Table;

import java.math.BigDecimal;

@Entity
@Table(name = "invoice_items")
public class InvoiceItem extends BaseEntity {
    @Column(name = "invoice_id", nullable = false)
    public Long invoiceId;
    @Column(name = "fee_type_id")
    public Long feeTypeId;
    @Column(nullable = false)
    public String description;
    @Column(nullable = false)
    public BigDecimal quantity = BigDecimal.ONE;
    @Column(name = "unit_price", nullable = false)
    public BigDecimal unitPrice = BigDecimal.ZERO;
    @Column(nullable = false)
    public BigDecimal amount = BigDecimal.ZERO;
}
