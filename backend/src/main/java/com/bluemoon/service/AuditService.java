package com.bluemoon.service;

import com.bluemoon.domain.AuditLog;
import com.bluemoon.repo.AuditLogRepository;
import org.springframework.stereotype.Service;

@Service
public class AuditService {
    private final AuditLogRepository repository;

    public AuditService(AuditLogRepository repository) {
        this.repository = repository;
    }

    public void log(String username, String action, String entityType, Object entityId, String details) {
        AuditLog log = new AuditLog();
        log.username = username == null ? "system" : username;
        log.action = action;
        log.entityType = entityType;
        log.entityId = entityId == null ? null : String.valueOf(entityId);
        log.result = "SUCCESS";
        log.details = details;
        log.createdAt = java.time.LocalDateTime.now();
        repository.save(log);
    }
}
