package com.bluemoon.domain;

import jakarta.persistence.*;
import java.time.LocalDate;
import java.time.LocalDateTime;

@Entity
@Table(name = "residents")
public class Resident extends BaseEntity {
    @Column(name = "resident_code", nullable = false, unique = true)
    public String residentCode;
    @Column(name = "user_id", unique = true)
    public Long userId;
    @Column(name = "household_id")
    public Long householdId;
    @Column(name = "full_name", nullable = false)
    public String fullName;
    public LocalDate dob;
    public String gender;
    @Column(name = "id_number", unique = true)
    public String idNumber;
    public String phone;
    public String email;
    @Column(name = "relationship_to_head", nullable = false)
    public String relationshipToHead = "OTHER";
    @Column(name = "residence_type", nullable = false)
    public String residenceType = "PERMANENT";
    @Column(nullable = false)
    public String status = "ACTIVE";
    @Column(name = "created_at", nullable = false)
    public LocalDateTime createdAt = LocalDateTime.now();
    @Column(name = "updated_at", nullable = false)
    public LocalDateTime updatedAt = LocalDateTime.now();
}
