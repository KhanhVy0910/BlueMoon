package com.bluemoon.domain;

import jakarta.persistence.*;
import java.time.LocalDateTime;

@Entity
@Table(name = "access_cards")
public class AccessCard extends BaseEntity {
    @Column(name = "card_code", nullable = false, unique = true)
    public String cardCode;
    @Column(nullable = false)
    public String status = "AVAILABLE";
    @Column(name = "card_type", nullable = false)
    public String cardType = "ELEVATOR";
    public String note;
    @Column(name = "created_at", nullable = false)
    public LocalDateTime createdAt = LocalDateTime.now();
    @Column(name = "updated_at", nullable = false)
    public LocalDateTime updatedAt = LocalDateTime.now();
}
