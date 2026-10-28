package com.bluemoon.domain;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Table;

import java.time.LocalDateTime;

@Entity
@Table(name = "request_attachments")
public class RequestAttachment extends BaseEntity {
    @Column(name = "request_id", nullable = false)
    public Long requestId;
    @Column(name = "file_name", nullable = false)
    public String fileName;
    @Column(name = "file_path")
    public String filePath;
    @Column(name = "uploaded_by")
    public String uploadedBy;
    @Column(name = "created_at", nullable = false)
    public LocalDateTime createdAt = LocalDateTime.now();
}
