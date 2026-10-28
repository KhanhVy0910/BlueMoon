package com.bluemoon.domain;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Table;

import java.math.BigDecimal;
import java.time.LocalDateTime;

@Entity
@Table(name = "meter_readings")
public class MeterReading extends BaseEntity {
    @Column(name = "apartment_id", nullable = false)
    public Long apartmentId;
    @Column(name = "period_id", nullable = false)
    public Long periodId;
    @Column(name = "meter_type", nullable = false)
    public String meterType;
    @Column(name = "previous_value", nullable = false)
    public BigDecimal previousValue;
    @Column(name = "current_value", nullable = false)
    public BigDecimal currentValue;
    @Column(name = "recorded_by")
    public String recordedBy;
    @Column(name = "recorded_at")
    public LocalDateTime recordedAt;
    @Column(nullable = false)
    public String status = "VERIFIED";
}
