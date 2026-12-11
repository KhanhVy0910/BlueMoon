package com.bluemoon.domain;

import jakarta.persistence.*;
import java.io.Serializable;
import java.time.LocalDateTime;
import java.util.Objects;

@Entity
@Table(name = "announcement_recipients")
public class AnnouncementRecipient {
    @EmbeddedId
    public AnnouncementRecipientId id;

    @Column(name = "read_at")
    public LocalDateTime readAt;

    @Column(name = "created_at", nullable = false)
    public LocalDateTime createdAt = LocalDateTime.now();

    @Embeddable
    public static class AnnouncementRecipientId implements Serializable {
        @Column(name = "announcement_id")
        public Long announcementId;
        @Column(name = "user_id")
        public Long userId;

        public AnnouncementRecipientId() {
        }

        public AnnouncementRecipientId(Long announcementId, Long userId) {
            this.announcementId = announcementId;
            this.userId = userId;
        }

        @Override
        public boolean equals(Object o) {
            if (this == o) return true;
            if (!(o instanceof AnnouncementRecipientId that)) return false;
            return Objects.equals(announcementId, that.announcementId) && Objects.equals(userId, that.userId);
        }

        @Override
        public int hashCode() {
            return Objects.hash(announcementId, userId);
        }
    }
}
