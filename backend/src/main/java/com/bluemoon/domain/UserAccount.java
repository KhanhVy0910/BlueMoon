package com.bluemoon.domain;

import jakarta.persistence.*;
import java.time.LocalDateTime;

@Entity
@Table(name = "users")
public class UserAccount extends BaseEntity {
    @Column(nullable = false, unique = true)
    public String username;
    @Column(name = "password_hash", nullable = false)
    public String passwordHash;
    @Column(name = "full_name", nullable = false)
    public String fullName;
    public String phone;
    @Column(nullable = false, unique = true)
    public String email;
    @Column(name = "role_id", nullable = false)
    public Long roleId;
    @Column(name = "is_locked", nullable = false)
    public boolean locked = false;
    @Column(name = "approval_status", nullable = false)
    public String approvalStatus = "APPROVED";
    @Column(name = "requested_apartment_code")
    public String requestedApartmentCode;
    @Column(name = "requested_id_number")
    public String requestedIdNumber;
    @Column(name = "rejection_reason")
    public String rejectionReason;
    @Column(name = "approved_by")
    public Long approvedBy;
    @Column(name = "approved_at")
    public LocalDateTime approvedAt;
    @Column(name = "last_login_at")
    public LocalDateTime lastLoginAt;
    @Column(name = "has_completed_onboarding", nullable = false)
    public boolean hasCompletedOnboarding = false;
    @Column(name = "created_at", nullable = false)
    public LocalDateTime createdAt = LocalDateTime.now();
    @Column(name = "updated_at", nullable = false)
    public LocalDateTime updatedAt = LocalDateTime.now();
}
