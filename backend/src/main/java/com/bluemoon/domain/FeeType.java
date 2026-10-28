package com.bluemoon.domain;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Table;

import java.math.BigDecimal;
import java.time.LocalDate;

@Entity
@Table(name = "fee_types")
public class FeeType extends BaseEntity {
    @Column(nullable = false, unique = true)
    public String code;
    @Column(nullable = false)
    public String name;
    @Column(nullable = false)
    public String category;
    @Column(nullable = false)
    public String unit;
    @Column(nullable = false)
    public String formula;
    @Column(name = "unit_price", nullable = false)
    public BigDecimal unitPrice;
    @Column(name = "start_date")
    public LocalDate startDate;
    @Column(name = "end_date")
    public LocalDate endDate;
    @Column(nullable = false)
    public String status = "ACTIVE";
}
