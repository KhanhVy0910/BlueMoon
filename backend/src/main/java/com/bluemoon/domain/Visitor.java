package com.bluemoon.domain;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Table;

import java.time.LocalDateTime;

@Entity
@Table(name = "visitors")
public class Visitor extends BaseEntity {
    @Column(name = "visitor_name", nullable = false)
    public String visitorName;
    @Column(name = "apartment_id", nullable = false)
    public Long apartmentId;
    @Column(name = "registrant_name")
    public String registrantName;
    @Column(name = "expected_at", nullable = false)
    public LocalDateTime expectedAt;
    @Column(name = "checked_in_at")
    public LocalDateTime checkedInAt;
    @Column(name = "checked_out_at")
    public LocalDateTime checkedOutAt;
    @Column(name = "confirmed_by")
    public String confirmedBy;
    @Column(nullable = false)
    public String status = "REGISTERED";
    public String note;
    @Column(name = "created_at", nullable = false)
    public LocalDateTime createdAt = LocalDateTime.now();
}
