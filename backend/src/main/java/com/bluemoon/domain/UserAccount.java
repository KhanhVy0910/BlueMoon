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
    @Column(name = "last_login_at")
    public LocalDateTime lastLoginAt;
    @Column(name = "created_at", nullable = false)
    public LocalDateTime createdAt = LocalDateTime.now();
    @Column(name = "updated_at", nullable = false)
    public LocalDateTime updatedAt = LocalDateTime.now();
}
