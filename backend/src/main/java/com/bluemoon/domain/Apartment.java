package com.bluemoon.domain;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Table;

import java.math.BigDecimal;
import java.time.LocalDateTime;

@Entity
@Table(name = "apartments")
public class Apartment extends BaseEntity {
    @Column(nullable = false, unique = true)
    public String code;
    @Column(name = "building_id", nullable = false)
    public Long buildingId;
    @Column(name = "floor_id", nullable = false)
    public Long floorId;
    @Column(nullable = false)
    public BigDecimal area;
    @Column(nullable = false)
    public String type;
    @Column(nullable = false)
    public String status = "VACANT";
    @Column(name = "owner_id")
    public Long ownerId;
    @Column(name = "created_at", nullable = false)
    public LocalDateTime createdAt = LocalDateTime.now();
}
