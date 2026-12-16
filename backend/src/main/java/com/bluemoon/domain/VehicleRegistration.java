package com.bluemoon.domain;

import jakarta.persistence.*;
import java.time.LocalDate;
import java.time.LocalDateTime;

@Entity
@Table(name = "vehicle_registrations")
public class VehicleRegistration extends BaseEntity {
    @Column(name = "vehicle_id", nullable = false)
    public Long vehicleId;
    @Column(name = "resident_id", nullable = false)
    public Long residentId;
    @Column(name = "apartment_id", nullable = false)
    public Long apartmentId;
    @Column(name = "start_date", nullable = false)
    public LocalDate startDate;
    @Column(name = "end_date")
    public LocalDate endDate;
    @Column(nullable = false)
    public String status = "PENDING";
    @Column(name = "created_by")
    public Long createdBy;
    @Column(name = "approved_by")
    public Long approvedBy;
    @Column(name = "approved_at")
    public LocalDateTime approvedAt;
    public String note;
    @Column(name = "rejection_reason")
    public String rejectionReason;
    @Column(name = "created_at", nullable = false)
    public LocalDateTime createdAt = LocalDateTime.now();
    @Column(name = "updated_at", nullable = false)
    public LocalDateTime updatedAt = LocalDateTime.now();
}
