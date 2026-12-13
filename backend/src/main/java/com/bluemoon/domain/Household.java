package com.bluemoon.domain;

import jakarta.persistence.*;
import java.time.LocalDateTime;

@Entity
@Table(name = "households")
public class Household extends BaseEntity {
    @Column(name = "household_code", nullable = false, unique = true)
    public String householdCode;
    @Column(name = "apartment_id", nullable = false)
    public Long apartmentId;
    @Column(nullable = false)
    public String status = "ACTIVE";
    @Column(name = "created_at", nullable = false)
    public LocalDateTime createdAt = LocalDateTime.now();
    @Column(name = "updated_at", nullable = false)
    public LocalDateTime updatedAt = LocalDateTime.now();
}
