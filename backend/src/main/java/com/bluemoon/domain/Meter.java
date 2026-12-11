package com.bluemoon.domain;

import jakarta.persistence.*;
import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;

@Entity
@Table(name = "meters")
public class Meter extends BaseEntity {
    @Column(name = "meter_code", nullable = false, unique = true)
    public String meterCode;
    @Column(name = "apartment_id", nullable = false)
    public Long apartmentId;
    @Column(name = "meter_type", nullable = false)
    public String meterType;
    @Column(name = "initial_reading", nullable = false)
    public BigDecimal initialReading = BigDecimal.ZERO;
    @Column(name = "installed_date")
    public LocalDate installedDate;
    @Column(nullable = false)
    public String status = "ACTIVE";
    public String note;
    @Column(name = "created_at", nullable = false)
    public LocalDateTime createdAt = LocalDateTime.now();
    @Column(name = "updated_at", nullable = false)
    public LocalDateTime updatedAt = LocalDateTime.now();
}
