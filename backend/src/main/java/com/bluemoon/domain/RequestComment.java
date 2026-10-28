package com.bluemoon.domain;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Table;

import java.time.LocalDateTime;

@Entity
@Table(name = "request_comments")
public class RequestComment extends BaseEntity {
    @Column(name = "request_id", nullable = false)
    public Long requestId;
    @Column(name = "user_name", nullable = false)
    public String userName;
    @Column(nullable = false)
    public String content;
    @Column(name = "internal_note", nullable = false)
    public boolean internalNote;
    @Column(name = "created_at", nullable = false)
    public LocalDateTime createdAt = LocalDateTime.now();
}
