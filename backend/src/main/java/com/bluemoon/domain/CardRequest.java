package com.bluemoon.domain;

import jakarta.persistence.*;
import java.time.LocalDateTime;

@Entity
@Table(name = "card_requests")
public class CardRequest extends BaseEntity {
    @Column(name = "resident_id", nullable = false)
    public Long residentId;
    @Column(name = "apartment_id", nullable = false)
    public Long apartmentId;
    @Column(name = "usage_type", nullable = false)
    public String usageType = "PARKING";
    @Column(name = "vehicle_registration_id", nullable = false)
    public Long vehicleRegistrationId;
    @Column(nullable = false)
    public String status = "PENDING";
    public String note;
    @Column(name = "rejection_reason")
    public String rejectionReason;
    @Column(name = "assignment_id")
    public Long assignmentId;
    @Column(name = "approved_by")
    public Long approvedBy;
    @Column(name = "approved_at")
    public LocalDateTime approvedAt;
    @Column(name = "created_at", nullable = false)
    public LocalDateTime createdAt = LocalDateTime.now();
    @Column(name = "updated_at", nullable = false)
    public LocalDateTime updatedAt = LocalDateTime.now();
}
