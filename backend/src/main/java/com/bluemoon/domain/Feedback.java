package com.bluemoon.domain;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Table;

import java.time.LocalDateTime;

@Entity
@Table(name = "feedbacks")
public class Feedback extends BaseEntity {
    @Column(name = "resident_id")
    public Long residentId;
    @Column(name = "resident_name", nullable = false)
    public String residentName;
    @Column(name = "apartment_code")
    public String apartmentCode;
    @Column(nullable = false)
    public String service;
    @Column(nullable = false)
    public Integer rating;
    public String content;
    public String reply;
    @Column(name = "reply_status", nullable = false)
    public String replyStatus = "PENDING";
    @Column(name = "created_at", nullable = false)
    public LocalDateTime createdAt = LocalDateTime.now();
}
