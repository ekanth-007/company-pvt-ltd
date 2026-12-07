package com.friendship.service.impl;

import com.friendship.entity.AuditLog;
import com.friendship.entity.User;
import com.friendship.repository.AuditLogRepository;
import com.friendship.service.AuditLogService;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@RequiredArgsConstructor
public class AuditLogServiceImpl implements AuditLogService {

    private final AuditLogRepository auditLogRepository;

    @Override
    @Transactional
    public void record(
            User actor,
            String action,
            String entityType,
            String entityId,
            String detailsJson,
            String ipAddress
    ) {
        AuditLog logEntry = new AuditLog();
        logEntry.setActor(actor);
        logEntry.setActorEmail(actor != null ? actor.getEmail() : null);
        logEntry.setAction(action);
        logEntry.setEntityType(entityType);
        logEntry.setEntityId(entityId);
        logEntry.setDetailsJson(detailsJson);
        logEntry.setIpAddress(ipAddress);
        auditLogRepository.save(logEntry);
    }
}
