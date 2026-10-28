package com.bluemoon.domain;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Table;

import java.time.LocalDate;

@Entity
@Table(name = "vehicles")
public class Vehicle extends BaseEntity {
    @Column(name = "plate_number", nullable = false)
    public String plateNumber;
    @Column(name = "vehicle_type", nullable = false)
    public String vehicleType;
    @Column(name = "apartment_id", nullable = false)
    public Long apartmentId;
    @Column(name = "owner_name")
    public String ownerName;
    @Column(name = "card_code")
    public String cardCode;
    public String slot;
    @Column(name = "registered_at", nullable = false)
    public LocalDate registeredAt;
    @Column(nullable = false)
    public String status = "ACTIVE";
}
