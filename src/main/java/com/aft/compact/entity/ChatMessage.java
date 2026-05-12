package com.aft.compact.entity;

import jakarta.persistence.*;
import lombok.Data;
import java.time.LocalDateTime;

@Data
@Entity
@Table(name = "chat_messages")
public class ChatMessage {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne
    @JoinColumn(name = "sender_id")
    private User sender;

    @ManyToOne
    @JoinColumn(name = "receiver_id")
    private User receiverUser;

    private String receiver;

    @Column(columnDefinition = "TEXT")
    private String content;

    private LocalDateTime sentAt;

    public String getSenderEmail() {
        return sender != null ? sender.getEmail() : null;
    }

    public String getReceiverEmail() {
        if (receiverUser != null) {
            return receiverUser.getEmail();
        }
        return receiver;
    }

    @PrePersist
    public void prePersist() {
        this.sentAt = LocalDateTime.now();
    }
}