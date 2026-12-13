package com.bluemoon.domain;

import jakarta.persistence.*;
import java.math.BigDecimal;
import java.time.LocalDateTime;

@Entity
@Table(name = "apartments")
public class Apartment extends BaseEntity {
    @Column(name = "apartment_code", nullable = false, unique = true)
    public String apartmentCode;
    @Column(name = "floor_id", nullable = false)
    public Long floorId;
    @Column(nullable = false)
    public BigDecimal area;
    @Column(name = "apartment_type", nullable = false)
    public String apartmentType;
    @Column(nullable = false)
    public String status = "VACANT";
    public String note;
    @Column(name = "created_at", nullable = false)
    public LocalDateTime createdAt = LocalDateTime.now();
    @Column(name = "updated_at", nullable = false)
    public LocalDateTime updatedAt = LocalDateTime.now();
}
