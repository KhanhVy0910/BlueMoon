package com.bluemoon.domain;

import jakarta.persistence.*;
import java.time.LocalDateTime;

@Entity
@Table(name = "maintenance_requests")
public class MaintenanceRequest extends BaseEntity {
    @Column(nullable = false)
    public String title;
    @Column(columnDefinition = "text")
    public String description;
    @Column(nullable = false)
    public String category;
    @Column(name = "apartment_id")
    public Long apartmentId;
    @Column(name = "location_text", nullable = false)
    public String locationText;
    @Column(nullable = false)
    public String status = "PENDING";
    @Column(name = "reported_by")
    public Long reportedBy;
    @Column(name = "handled_by")
    public Long handledBy;
    @Column(name = "resolution_note")
    public String resolutionNote;
    @Column(name = "created_at", nullable = false)
    public LocalDateTime createdAt = LocalDateTime.now();
    @Column(name = "completed_at")
    public LocalDateTime completedAt;
    @Column(name = "updated_at", nullable = false)
    public LocalDateTime updatedAt = LocalDateTime.now();
}
