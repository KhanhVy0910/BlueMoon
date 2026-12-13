package com.bluemoon.domain;

import jakarta.persistence.*;
import java.time.LocalDate;
import java.time.LocalDateTime;

@Entity
@Table(name = "resident_changes")
public class ResidentChange extends BaseEntity {
    @Column(name = "resident_id", nullable = false)
    public Long residentId;
    @Column(name = "change_date", nullable = false)
    public LocalDate changeDate;
    @Column(name = "change_type", nullable = false)
    public String changeType;
    @Column(name = "from_household_id")
    public Long fromHouseholdId;
    @Column(name = "to_household_id")
    public Long toHouseholdId;
    public String note;
    @Column(name = "recorded_by")
    public Long recordedBy;
    @Column(name = "created_at", nullable = false)
    public LocalDateTime createdAt = LocalDateTime.now();
}
