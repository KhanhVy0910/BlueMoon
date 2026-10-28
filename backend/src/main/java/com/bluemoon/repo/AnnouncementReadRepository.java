package com.bluemoon.repo;

import com.bluemoon.domain.AnnouncementRead;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface AnnouncementReadRepository extends JpaRepository<AnnouncementRead, Long> {
    Optional<AnnouncementRead> findByAnnouncementIdAndResidentId(Long announcementId, Long residentId);
    List<AnnouncementRead> findByResidentId(Long residentId);
    long countByAnnouncementId(Long announcementId);
}
