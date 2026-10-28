package com.bluemoon.repo;

import com.bluemoon.domain.RequestAttachment;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface RequestAttachmentRepository extends JpaRepository<RequestAttachment, Long> {
    List<RequestAttachment> findByRequestIdOrderByCreatedAtAsc(Long requestId);
}
