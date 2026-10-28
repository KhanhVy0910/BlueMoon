package com.bluemoon.domain;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Table;

import java.time.LocalDateTime;

@Entity
@Table(name = "announcements")
public class Announcement extends BaseEntity {
    @Column(nullable = false)
    public String title;
    @Column(nullable = false)
    public String content;
    @Column(nullable = false)
    public String category;
    @Column(nullable = false)
    public String priority = "NORMAL";
    @Column(name = "target_type", nullable = false)
    public String targetType = "ALL";
    @Column(name = "target_value")
    public String targetValue;
    @Column(nullable = false)
    public String status = "DRAFT";
    @Column(name = "published_at")
    public LocalDateTime publishedAt;
    @Column(name = "ends_at")
    public LocalDateTime endsAt;
    @Column(name = "created_by")
    public String createdBy;
    @Column(name = "total_recipients", nullable = false)
    public int totalRecipients;
    @Column(name = "read_count", nullable = false)
    public int readCount;
    @Column(name = "attachment_name")
    public String attachmentName;
    @Column(name = "created_at", nullable = false)
    public LocalDateTime createdAt = LocalDateTime.now();
}
