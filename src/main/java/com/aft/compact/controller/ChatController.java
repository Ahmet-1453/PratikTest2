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

import java.time.format.DateTimeFormatter;
import java.util.*;

@Controller
@RequestMapping("/api/chat")
public class ChatController {

    @Autowired
    private SimpMessagingTemplate messagingTemplate;

    @Autowired
    private ChatMessageRepository chatMessageRepository;

    @Autowired
    private UserRepository userRepository;

    // Mesaj gönder (WebSocket)
    @MessageMapping("/chat.send")
    public void sendMessage(@Payload Map<String, String> payload) {
        String sender   = payload.getOrDefault("sender", "Anonim");
        String receiver = payload.getOrDefault("receiver", "ALL");
        String content  = payload.getOrDefault("content", "");

        // DB'ye kaydet
        ChatMessage msg = new ChatMessage();
        msg.setSender(sender);
        msg.setReceiver(receiver);
        msg.setContent(content);
        chatMessageRepository.save(msg);

        // Cevap paketi
        Map<String, String> response = new HashMap<>();
        response.put("sender", sender);
        response.put("receiver", receiver);
        response.put("content", content);
        response.put("time", msg.getSentAt()
                .format(DateTimeFormatter.ofPattern("HH:mm")));

        if ("ALL".equals(receiver)) {
            // Genel kanal → herkese yayınla
            messagingTemplate.convertAndSend("/topic/chat.ALL", response);
        } else {
            // Özel mesaj → sadece alıcıya ve gönderene
            messagingTemplate.convertAndSendToUser(receiver, "/queue/messages", response);
            messagingTemplate.convertAndSendToUser(sender,   "/queue/messages", response);
        }
    }

    // Kullanıcı listesini getir (REST)
    @GetMapping("/users")
    @ResponseBody
    public ResponseEntity<?> getUsers() {
        List<User> users = userRepository.findAll();
        List<Map<String, Object>> result = new ArrayList<>();
        for (User u : users) {
            Map<String, Object> item = new HashMap<>();
            item.put("email", u.getEmail());
            item.put("username", u.getUsername());
            item.put("role", u.getRole());
            result.add(item);
        }
        return ResponseEntity.ok(result);
    }

    // İki kullanıcı arası geçmiş (REST)
    @GetMapping("/history")
    @ResponseBody
    public ResponseEntity<?> getHistory(
            @RequestParam String user1,
            @RequestParam String user2) {
        List<ChatMessage> msgs = chatMessageRepository.findConversation(user1, user2);
        return ResponseEntity.ok(formatMessages(msgs));
    }

    // Genel kanal geçmişi (REST)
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
            item.put("sender",   m.getSender());
            item.put("receiver", m.getReceiver());
            item.put("content",  m.getContent());
            item.put("time",     m.getSentAt()
                    .format(DateTimeFormatter.ofPattern("HH:mm dd.MM")));
            result.add(item);
        }
        return result;
    }
}