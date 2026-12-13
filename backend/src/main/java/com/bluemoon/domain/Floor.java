package com.bluemoon.domain;

import jakarta.persistence.*;
import java.time.LocalDateTime;

@Entity
@Table(name = "floors")
public class Floor extends BaseEntity {
    @Column(name = "building_id", nullable = false)
    public Long buildingId;
    @Column(name = "floor_number", nullable = false)
    public Integer floorNumber;
    @Column(nullable = false)
    public String status = "ACTIVE";
    @Column(name = "created_at", nullable = false)
    public LocalDateTime createdAt = LocalDateTime.now();
    @Column(name = "updated_at", nullable = false)
    public LocalDateTime updatedAt = LocalDateTime.now();
}
