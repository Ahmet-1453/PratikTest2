package com.aft.compact.controller;

import com.aft.compact.entity.ChatMessage;
import com.aft.compact.entity.User;
import com.aft.compact.repository.ChatMessageRepository;
import com.aft.compact.repository.UserRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.messaging.handler.annotation.MessageMapping;
import org.springframework.messaging.handler.annotation.Payload;
import org.springframework.messaging.simp.SimpMessagingTemplate;
import org.springframework.stereotype.Controller;
import org.springframework.web.bind.annotation.*;

import java.security.Principal;
import java.time.format.DateTimeFormatter;
import java.util.*;

@Controller
@RequestMapping("/api/chat")
public class ChatController {

    @Autowired private SimpMessagingTemplate messagingTemplate;
    @Autowired private ChatMessageRepository chatMessageRepository;
    @Autowired private UserRepository userRepository;

    // DEĞİŞİKLİK: Principal principal parametresi eklendi.
    // Bu sayede mesajı atan kişinin kimliği payload'dan değil, güvenli Spring oturumundan alınır.
    @MessageMapping("/chat.send")
    public void sendMessage(@Payload Map<String, String> payload, Principal principal) {

        // GÜVENLİK DÜZELTMESİ: İstemciden gelen sahte bir "sender" yerine, doğrulanmış kullanıcının adını al.
        // Eğer STOMP Principal henüz ayarlanmamışsa (null ise), geriye dönük uyumluluk için payload'a düş.
        String senderEmail = (principal != null && principal.getName() != null)
                ? principal.getName()
                : payload.getOrDefault("sender", "");

        String receiver = payload.getOrDefault("receiver", "ALL");
        String content  = payload.getOrDefault("content", "");

        Optional<User> senderUser = userRepository.findByEmail(senderEmail);
        if (senderUser.isEmpty()) return;

        ChatMessage msg = new ChatMessage();
        msg.setSender(senderUser.get());
        msg.setReceiver(receiver);
        if (!"ALL".equals(receiver)) {
            userRepository.findByEmail(receiver).ifPresent(msg::setReceiverUser);
        }
        msg.setContent(content);
        chatMessageRepository.save(msg);

        Map<String, String> response = new HashMap<>();
        response.put("sender", senderEmail);
        response.put("receiver", receiver);
        response.put("content", content);
        response.put("time", msg.getSentAt().format(DateTimeFormatter.ofPattern("HH:mm dd.MM")));

        if ("ALL".equals(receiver)) {
            messagingTemplate.convertAndSend("/topic/chat.ALL", response);
        } else {
            messagingTemplate.convertAndSendToUser(receiver, "/queue/messages", response);
            messagingTemplate.convertAndSendToUser(senderEmail, "/queue/messages", response);
        }
    }

    @GetMapping("/users")
    @ResponseBody
    public ResponseEntity<?> getUsers() {
        List<User> users = userRepository.findAll();
        List<Map<String, Object>> result = new ArrayList<>();
        for (User u : users) {
            Map<String, Object> item = new HashMap<>();
            item.put("email",    u.getEmail());
            item.put("username", u.getUsername());
            item.put("role",     u.getRole());
            result.add(item);
        }
        return ResponseEntity.ok(result);
    }

    @GetMapping("/history")
    @ResponseBody
    public ResponseEntity<?> getHistory(
            @RequestParam String user1,
            @RequestParam String user2) {
        List<ChatMessage> msgs = chatMessageRepository.findConversation(user1, user2);
        return ResponseEntity.ok(formatMessages(msgs));
    }

    @GetMapping("/history/general")
    @ResponseBody
    public ResponseEntity<?> getGeneralHistory() {
        List<ChatMessage> msgs = chatMessageRepository
                .findTop50ByReceiverOrderBySentAtAsc("ALL");
        return ResponseEntity.ok(formatMessages(msgs));
    }

    private List<Map<String, String>> formatMessages(List<ChatMessage> msgs) {
        List<Map<String, String>> result = new ArrayList<>();
        for (ChatMessage m : msgs) {
            Map<String, String> item = new HashMap<>();
            item.put("sender",   m.getSenderEmail() != null ? m.getSenderEmail() : "");
            item.put("receiver", m.getReceiverEmail() != null ? m.getReceiverEmail() : "");
            item.put("content",  m.getContent());
            item.put("time",     m.getSentAt()
                    .format(DateTimeFormatter.ofPattern("HH:mm dd.MM")));
            result.add(item);
        }
        return result;
    }
}