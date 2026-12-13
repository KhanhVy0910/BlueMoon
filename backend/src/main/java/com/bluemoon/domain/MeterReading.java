package com.bluemoon.domain;

import jakarta.persistence.*;
import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;

@Entity
@Table(name = "meter_readings")
public class MeterReading extends BaseEntity {
    @Column(name = "meter_id", nullable = false)
    public Long meterId;
    @Column(name = "billing_period_id", nullable = false)
    public Long billingPeriodId;
    @Column(name = "start_reading", nullable = false)
    public BigDecimal startReading;
    @Column(name = "end_reading", nullable = false)
    public BigDecimal endReading;
    public BigDecimal consumption;
    @Column(name = "reading_date", nullable = false)
    public LocalDate readingDate;
    @Column(nullable = false)
    public String status = "PENDING";
    @Column(name = "recorded_by")
    public Long recordedBy;
    @Column(name = "verified_by")
    public Long verifiedBy;
    @Column(name = "verified_at")
    public LocalDateTime verifiedAt;
    @Column(name = "rejection_reason")
    public String rejectionReason;
    public String note;
    @Column(name = "created_at", nullable = false)
    public LocalDateTime createdAt = LocalDateTime.now();
    @Column(name = "updated_at", nullable = false)
    public LocalDateTime updatedAt = LocalDateTime.now();
}
