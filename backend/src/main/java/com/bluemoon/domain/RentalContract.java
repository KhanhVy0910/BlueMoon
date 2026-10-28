package com.bluemoon.domain;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Table;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;

@Entity
@Table(name = "rental_contracts")
public class RentalContract extends BaseEntity {
    @Column(name = "apartment_id", nullable = false)
    public Long apartmentId;
    @Column(name = "resident_id", nullable = false)
    public Long residentId;
    @Column(name = "start_date", nullable = false)
    public LocalDate startDate;
    @Column(name = "end_date")
    public LocalDate endDate;
    @Column(name = "rent_amount", nullable = false)
    public BigDecimal rentAmount = BigDecimal.ZERO;
    @Column(nullable = false)
    public BigDecimal deposit = BigDecimal.ZERO;
    @Column(nullable = false)
    public String status = "ACTIVE";
    public String note;
    @Column(name = "created_at", nullable = false)
    public LocalDateTime createdAt = LocalDateTime.now();
}
