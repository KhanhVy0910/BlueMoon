package com.bluemoon.domain;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Table;

import java.time.LocalDate;
import java.time.LocalDateTime;

@Entity
@Table(name = "residents")
public class Resident extends BaseEntity {
    @Column(nullable = false, unique = true)
    public String code;
    @Column(name = "full_name", nullable = false)
    public String fullName;
    public String phone;
    public String email;
    @Column(name = "apartment_id")
    public Long apartmentId;
    public String relationship;
    @Column(name = "start_date")
    public LocalDate startDate;
    @Column(name = "end_date")
    public LocalDate endDate;
    @Column(nullable = false)
    public String status = "ACTIVE";
    @Column(name = "created_at", nullable = false)
    public LocalDateTime createdAt = LocalDateTime.now();
}
