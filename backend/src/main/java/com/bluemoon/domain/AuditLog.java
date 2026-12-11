package com.bluemoon.domain;

import jakarta.persistence.*;
import java.time.LocalDateTime;

@Entity
@Table(name = "audit_logs")
public class AuditLog extends BaseEntity {
    @Column(name = "user_id")
    public Long userId;
    @Column(nullable = false)
    public String action;
    @Column(name = "entity_type", nullable = false)
    public String entityType;
    @Column(name = "entity_id")
    public Long entityId;
    @Column(nullable = false)
    public String status = "SUCCESS";
    @Column(columnDefinition = "text")
    public String details;
    @Column(name = "ip_address")
    public String ipAddress;
    @Column(name = "created_at", nullable = false)
    public LocalDateTime createdAt = LocalDateTime.now();
}
