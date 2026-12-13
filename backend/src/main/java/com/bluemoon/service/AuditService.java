package com.bluemoon.service;

import com.bluemoon.domain.AuditLog;
import com.bluemoon.repo.AuditLogRepository;
import org.springframework.stereotype.Service;

import java.time.LocalDateTime;

@Service
public class AuditService {
    private final AuditLogRepository repository;

    public AuditService(AuditLogRepository repository) {
        this.repository = repository;
    }

    public void log(Long userId, String action, String entityType, Long entityId, String details) {
        AuditLog log = new AuditLog();
        log.userId = userId;
        log.action = action;
        log.entityType = entityType;
        log.entityId = entityId;
        log.status = "SUCCESS";
        log.details = details;
        log.createdAt = LocalDateTime.now();
        repository.save(log);
    }
}
