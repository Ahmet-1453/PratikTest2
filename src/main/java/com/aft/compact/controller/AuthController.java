package com.aft.compact.controller;

import com.aft.compact.dto.LoginRequest;
import com.aft.compact.dto.RegisterRequest;
import com.aft.compact.dto.UpdatePasswordRequest;
import com.aft.compact.entity.User;
import com.aft.compact.repository.UserRepository;
import com.aft.compact.service.AuthService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import java.util.Map;
import java.util.Optional;

@RestController
@RequestMapping("/api/auth")
@RequiredArgsConstructor
public class AuthController {

    private final AuthService authService;
    private final UserRepository userRepository;

    @PostMapping("/register")
    public ResponseEntity<String> register(@Valid @RequestBody RegisterRequest request) {
        try {
            String result = authService.register(request);
            return ResponseEntity.ok(result);
        } catch (Exception e) {
            return ResponseEntity.status(HttpStatus.BAD_REQUEST).body("Kayıt başarısız: " + e.getMessage());
        }
    }

    @PostMapping("/login")
    public ResponseEntity<String> login(@Valid @RequestBody LoginRequest request) {
        try {
            String token = authService.login(request);
            return ResponseEntity.ok(token);
        } catch (RuntimeException e) {
            return ResponseEntity.status(HttpStatus.UNAUTHORIZED).body(e.getMessage());
        }
    }

    @PostMapping("/update-password")
    public ResponseEntity<String> updatePassword(@Valid @RequestBody UpdatePasswordRequest request) {
        try {
            String result = authService.updatePassword(request);
            return ResponseEntity.ok(result);
        } catch (RuntimeException e) {
            return ResponseEntity.status(HttpStatus.BAD_REQUEST).body(e.getMessage());
        }
    }

    @PostMapping("/update-role")
    public ResponseEntity<?> updateRole(@RequestBody Map<String, String> body) {
        String email = Optional.ofNullable(body.get("email")).orElse("").trim();
        String newRole = Optional.ofNullable(body.get("role")).orElse("").trim();

        if (email.isEmpty() || newRole.isEmpty()) {
            return ResponseEntity.badRequest().body("Email ve rol boş olamaz");
        }

        // Sistem admini değiştirilemez
        if ("hasan.oguz@akgun.com.tr".equals(email)) {
            return ResponseEntity.badRequest().body("⚠️ Sistem admini değiştirilemez!");
        }

        Optional<User> userOpt = userRepository.findByEmail(email);
        if (userOpt.isEmpty()) {
            return ResponseEntity.badRequest().body("Kullanıcı bulunamadı: " + email);
        }

        User user = userOpt.get();
        user.setRole(newRole);
        userRepository.save(user);

        return ResponseEntity.ok("✅ " + email + " → " + newRole + " olarak güncellendi");
    }
}