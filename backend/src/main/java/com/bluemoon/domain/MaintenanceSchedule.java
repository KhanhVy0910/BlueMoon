package com.bluemoon.domain;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Table;

import java.math.BigDecimal;
import java.time.LocalDateTime;

@Entity
@Table(name = "maintenance_schedules")
public class MaintenanceSchedule extends BaseEntity {
    @Column(name = "facility_id", nullable = false)
    public Long facilityId;
    @Column(nullable = false)
    public String title;
    @Column(name = "scheduled_at", nullable = false)
    public LocalDateTime scheduledAt;
    @Column(name = "assigned_to")
    public String assignedTo;
    @Column(nullable = false)
    public String status = "SCHEDULED";
    @Column(nullable = false)
    public String priority = "NORMAL";
    public String result;
    @Column(nullable = false)
    public BigDecimal cost = BigDecimal.ZERO;
    public String materials;
    @Column(name = "completed_at")
    public LocalDateTime completedAt;
}
