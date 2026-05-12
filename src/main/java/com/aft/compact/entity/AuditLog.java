package com.aft.compact.entity;

import jakarta.persistence.*;
import lombok.Data;
import java.time.LocalDateTime;

@Data
@Entity
@Table(name = "audit_logs")
public class AuditLog {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne
    @JoinColumn(name = "user_id")
    private User user;

    private String action;
    private String detail;
    private LocalDateTime doneAt;

    @PrePersist
    public void prePersist() {
        this.doneAt = LocalDateTime.now();
    }
}