package com.bluemoon.domain;

import jakarta.persistence.*;
import java.time.LocalDateTime;

@Entity
@Table(name = "announcements")
public class Announcement extends BaseEntity {
    @Column(nullable = false)
    public String title;
    @Column(nullable = false, columnDefinition = "text")
    public String content;
    @Column(name = "is_important", nullable = false)
    public boolean isImportant = false;
    @Column(nullable = false)
    public String status = "DRAFT";
    @Column(nullable = false)
    public String audience = "ALL";
    @Column(name = "target_value")
    public String targetValue;
    @Column(name = "published_at")
    public LocalDateTime publishedAt;
    @Column(name = "created_by")
    public Long createdBy;
    @Column(name = "created_at", nullable = false)
    public LocalDateTime createdAt = LocalDateTime.now();
    @Column(name = "updated_at", nullable = false)
    public LocalDateTime updatedAt = LocalDateTime.now();
}
