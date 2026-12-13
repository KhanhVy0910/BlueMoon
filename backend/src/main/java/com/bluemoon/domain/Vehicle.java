package com.bluemoon.domain;

import jakarta.persistence.*;
import java.time.LocalDateTime;

@Entity
@Table(name = "vehicles")
public class Vehicle extends BaseEntity {
    @Column(name = "license_plate", nullable = false, unique = true)
    public String licensePlate;
    @Column(name = "vehicle_type", nullable = false)
    public String vehicleType;
    public String brand;
    public String color;
    @Column(name = "created_at", nullable = false)
    public LocalDateTime createdAt = LocalDateTime.now();
    @Column(name = "updated_at", nullable = false)
    public LocalDateTime updatedAt = LocalDateTime.now();
}
