package com.bluemoon.domain;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Table;

import java.time.LocalDate;

@Entity
@Table(name = "facilities")
public class Facility extends BaseEntity {
    @Column(nullable = false, unique = true)
    public String code;
    @Column(nullable = false)
    public String name;
    @Column(name = "building_id", nullable = false)
    public Long buildingId;
    public String location;
    @Column(name = "installed_at")
    public LocalDate installedAt;
    @Column(name = "last_check_at")
    public LocalDate lastCheckAt;
    @Column(name = "next_maintenance_at")
    public LocalDate nextMaintenanceAt;
    @Column(nullable = false)
    public String status = "ACTIVE";
    public String manufacturer;
}
