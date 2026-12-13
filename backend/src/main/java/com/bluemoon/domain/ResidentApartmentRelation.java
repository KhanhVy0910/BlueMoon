package com.bluemoon.domain;

import jakarta.persistence.*;
import java.time.LocalDate;
import java.time.LocalDateTime;

@Entity
@Table(name = "resident_apartment_relations")
public class ResidentApartmentRelation extends BaseEntity {
    @Column(name = "resident_id", nullable = false)
    public Long residentId;
    @Column(name = "apartment_id", nullable = false)
    public Long apartmentId;
    @Column(name = "relationship_type", nullable = false)
    public String relationshipType;
    @Column(name = "start_date", nullable = false)
    public LocalDate startDate;
    @Column(name = "end_date")
    public LocalDate endDate;
    @Column(nullable = false)
    public String status = "ACTIVE";
    @Column(name = "created_at", nullable = false)
    public LocalDateTime createdAt = LocalDateTime.now();
    @Column(name = "updated_at", nullable = false)
    public LocalDateTime updatedAt = LocalDateTime.now();
}
