package com.bluemoon.domain;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Table;

import java.time.LocalDateTime;

@Entity
@Table(name = "maintenance_requests")
public class MaintenanceRequest extends BaseEntity {
    @Column(nullable = false, unique = true)
    public String code;
    @Column(nullable = false)
    public String title;
    public String description;
    @Column(name = "apartment_id")
    public Long apartmentId;
    @Column(name = "created_by")
    public Long createdBy;
    @Column(name = "resident_name")
    public String residentName;
    @Column(nullable = false)
    public String category;
    @Column(nullable = false)
    public String priority = "NORMAL";
    @Column(nullable = false)
    public String status = "NEW";
    @Column(name = "assigned_to")
    public String assignedTo;
    public String location;
    @Column(name = "due_date")
    public LocalDateTime dueDate;
    @Column(name = "created_at", nullable = false)
    public LocalDateTime createdAt = LocalDateTime.now();
    @Column(name = "completed_at")
    public LocalDateTime completedAt;
    public Integer rating;
    @Column(name = "rating_comment")
    public String ratingComment;
}
