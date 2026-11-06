package com.bluemoon.domain;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Table;

import java.time.LocalDateTime;

@Entity
@Table(name = "users")
public class UserAccount extends BaseEntity {
    @Column(nullable = false, unique = true)
    public String username;
    @Column(nullable = false, unique = true)
    public String email;
    @Column(name = "password_hash", nullable = false)
    public String passwordHash;
    @Column(name = "full_name", nullable = false)
    public String fullName;
    public String phone;
    @Column(nullable = false)
    public String role;
    public String department;
    @Column(nullable = false)
    public String status = "ACTIVE";
    @Column(name = "resident_id")
    public Long residentId;
    @Column(name = "created_at", nullable = false)
    public LocalDateTime createdAt = LocalDateTime.now();
    @Column(name = "last_login_at")
    public LocalDateTime lastLoginAt;
    @Column(name = "has_completed_onboarding", nullable = false)
    public boolean hasCompletedOnboarding = false;
}
