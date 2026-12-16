package com.bluemoon.domain;

import jakarta.persistence.*;
import java.time.LocalDateTime;

@Entity
@Table(name = "user_notifications")
public class UserNotification extends BaseEntity {
    @Column(name = "user_id", nullable = false)
    public Long userId;
    @Column(nullable = false)
    public String title;
    @Column(nullable = false, columnDefinition = "text")
    public String content;
    @Column(nullable = false)
    public String type = "GENERAL";
    public String link;
    @Column(name = "read_at")
    public LocalDateTime readAt;
    @Column(name = "created_at", nullable = false)
    public LocalDateTime createdAt = LocalDateTime.now();
}
