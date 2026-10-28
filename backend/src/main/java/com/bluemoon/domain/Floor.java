package com.bluemoon.domain;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Table;

@Entity
@Table(name = "floors")
public class Floor extends BaseEntity {
    @Column(name = "building_id", nullable = false)
    public Long buildingId;
    @Column(name = "floor_number", nullable = false)
    public Integer floorNumber;
    @Column(nullable = false)
    public String name;
    @Column(nullable = false)
    public String status = "ACTIVE";
}
