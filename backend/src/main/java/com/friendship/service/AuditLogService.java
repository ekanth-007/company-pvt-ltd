package com.friendship.service;

import com.friendship.entity.User;

public interface AuditLogService {

    void record(User actor, String action, String entityType, String entityId, String detailsJson, String ipAddress);
}
