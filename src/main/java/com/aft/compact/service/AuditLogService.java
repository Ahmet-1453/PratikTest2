package com.aft.compact.service;

import com.aft.compact.entity.AuditLog;
import com.aft.compact.entity.User;
import com.aft.compact.repository.AuditLogRepository;
import com.aft.compact.repository.UserRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;

@Service
@RequiredArgsConstructor
public class AuditLogService {

    private final AuditLogRepository auditLogRepository;
    private final UserRepository userRepository;

    public void log(String userEmail, String action, String detail) {
        AuditLog log = new AuditLog();
        userRepository.findByEmail(userEmail).ifPresent(log::setUser);
        log.setAction(action);
        log.setDetail(detail);
        auditLogRepository.save(log);
    }
}