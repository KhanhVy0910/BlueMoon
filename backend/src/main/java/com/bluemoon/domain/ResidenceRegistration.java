package com.bluemoon.domain;

import jakarta.persistence.*;
import java.time.LocalDate;
import java.time.LocalDateTime;

@Entity
@Table(name = "residence_registrations")
public class ResidenceRegistration extends BaseEntity {
    @Column(name = "resident_id", nullable = false)
    public Long residentId;
    @Column(name = "registration_type", nullable = false)
    public String registrationType;
    @Column(name = "start_date", nullable = false)
    public LocalDate startDate;
    @Column(name = "end_date")
    public LocalDate endDate;
    @Column(name = "other_address", nullable = false)
    public String otherAddress;
    public String reason;
    @Column(name = "recorded_by")
    public Long recordedBy;
    @Column(name = "created_at", nullable = false)
    public LocalDateTime createdAt = LocalDateTime.now();
    @Column(name = "updated_at", nullable = false)
    public LocalDateTime updatedAt = LocalDateTime.now();
}
