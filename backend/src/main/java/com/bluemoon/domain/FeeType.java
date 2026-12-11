package com.bluemoon.domain;

import jakarta.persistence.*;
import java.math.BigDecimal;
import java.time.LocalDateTime;

@Entity
@Table(name = "fee_types")
public class FeeType extends BaseEntity {
    @Column(nullable = false, unique = true)
    public String code;
    @Column(nullable = false)
    public String name;
    @Column(nullable = false)
    public String category = "MANDATORY";
    @Column(name = "calculation_method", nullable = false)
    public String calculationMethod;
    @Column(name = "data_source", nullable = false)
    public String dataSource;
    @Column(name = "meter_type")
    public String meterType;
    @Column(name = "vehicle_type")
    public String vehicleType;
    public String unit;
    @Column(name = "default_unit_price")
    public BigDecimal defaultUnitPrice;
    @Column(name = "is_active", nullable = false)
    public boolean isActive = true;
    public String description;
    @Column(name = "created_at", nullable = false)
    public LocalDateTime createdAt = LocalDateTime.now();
    @Column(name = "updated_at", nullable = false)
    public LocalDateTime updatedAt = LocalDateTime.now();
}
