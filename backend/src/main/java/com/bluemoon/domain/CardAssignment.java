package com.bluemoon.domain;

import jakarta.persistence.*;
import java.time.LocalDateTime;

@Entity
@Table(name = "card_assignments")
public class CardAssignment extends BaseEntity {
    @Column(name = "card_id", nullable = false)
    public Long cardId;
    @Column(name = "resident_id", nullable = false)
    public Long residentId;
    @Column(name = "apartment_id", nullable = false)
    public Long apartmentId;
    @Column(name = "usage_type", nullable = false)
    public String usageType;
    @Column(name = "vehicle_registration_id")
    public Long vehicleRegistrationId;
    @Column(name = "issued_at", nullable = false)
    public LocalDateTime issuedAt = LocalDateTime.now();
    @Column(name = "ended_at")
    public LocalDateTime endedAt;
    @Column(name = "end_reason")
    public String endReason;
    @Column(name = "issued_by")
    public Long issuedBy;
    @Column(name = "ended_by")
    public Long endedBy;
    public String note;
    @Column(name = "fulfillment_status", nullable = false)
    public String fulfillmentStatus = "ACTIVE";
    @Column(name = "physical_confirmed_by")
    public Long physicalConfirmedBy;
    @Column(name = "physical_confirmed_at")
    public LocalDateTime physicalConfirmedAt;
    @Column(name = "delivered_by")
    public Long deliveredBy;
    @Column(name = "delivered_at")
    public LocalDateTime deliveredAt;
    @Column(name = "created_at", nullable = false)
    public LocalDateTime createdAt = LocalDateTime.now();
    @Column(name = "updated_at", nullable = false)
    public LocalDateTime updatedAt = LocalDateTime.now();
}
