package com.bluemoon.repo;

import com.bluemoon.domain.AnnouncementRecipient;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface AnnouncementRecipientRepository extends JpaRepository<AnnouncementRecipient, AnnouncementRecipient.AnnouncementRecipientId> {
    List<AnnouncementRecipient> findByIdAnnouncementId(Long announcementId);
    List<AnnouncementRecipient> findByIdUserId(Long userId);
    Optional<AnnouncementRecipient> findByIdAnnouncementIdAndIdUserId(Long announcementId, Long userId);
    void deleteByIdAnnouncementId(Long announcementId);
    long countByIdUserIdAndReadAtIsNull(Long userId);
}
