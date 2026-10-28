package com.bluemoon.domain;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Table;

import java.time.LocalDateTime;

@Entity
@Table(name = "announcement_reads")
public class AnnouncementRead extends BaseEntity {
    @Column(name = "announcement_id", nullable = false)
    public Long announcementId;
    @Column(name = "resident_id", nullable = false)
    public Long residentId;
    @Column(name = "read_at", nullable = false)
    public LocalDateTime readAt = LocalDateTime.now();
}
