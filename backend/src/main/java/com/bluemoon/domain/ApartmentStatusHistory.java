package com.bluemoon.domain;

import jakarta.persistence.*;
import java.time.LocalDateTime;

@Entity
@Table(name = "apartment_status_history")
public class ApartmentStatusHistory extends BaseEntity {
    @Column(name = "apartment_id", nullable = false)
    public Long apartmentId;
    @Column(name = "old_status")
    public String oldStatus;
    @Column(name = "new_status", nullable = false)
    public String newStatus;
    public String reason;
    @Column(name = "changed_by")
    public Long changedBy;
    @Column(name = "changed_at", nullable = false)
    public LocalDateTime changedAt = LocalDateTime.now();
}
