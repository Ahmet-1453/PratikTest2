package com.aft.compact.service;

import com.aft.compact.dto.LoginRequest;
import com.aft.compact.dto.RegisterRequest;
import com.aft.compact.dto.UpdatePasswordRequest;
import com.aft.compact.entity.User;
import com.aft.compact.repository.UserRepository;
import com.aft.compact.security.JwtTokenProvider;
import lombok.RequiredArgsConstructor;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;

import java.util.Optional;

@Service
@RequiredArgsConstructor
public class AuthService {

    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;
    private final JwtTokenProvider jwtTokenProvider;

    public String register(RegisterRequest request) {
        String email = Optional.ofNullable(request.getEmail()).orElse("").trim();
        String username = Optional.ofNullable(request.getUsername()).orElse("").trim();

        if (userRepository.existsByEmail(email)) {
            throw new RuntimeException("Bu email zaten kayıtlı");
        }
        if (userRepository.findByUsername(username).isPresent()) {
            throw new RuntimeException("Bu kullanıcı adı zaten kayıtlı");
        }

        User user = User.builder()
                .email(email)
                .username(username)
                .password(passwordEncoder.encode(request.getPassword()))
                .role("USER")
                .build();

        userRepository.save(user);
        return "Kayıt başarılı";
    }

    public String login(LoginRequest request) {
        User user = userRepository.findByEmail(request.getEmail())
                .orElseThrow(() -> new RuntimeException("Kullanıcı bulunamadı"));

        if (!passwordEncoder.matches(request.getPassword(), user.getPassword())) {
            throw new RuntimeException("Şifre hatalı");
        }

        String role = Optional.ofNullable(user.getRole()).filter(r -> !r.isBlank()).orElse("USER");
        return jwtTokenProvider.generateToken(user.getEmail(), role);
    }

    public String updatePassword(UpdatePasswordRequest request) {
        User user = userRepository.findByEmail(request.getEmail())
                .orElseThrow(() -> new RuntimeException("Kullanıcı bulunamadı"));

        user.setPassword(passwordEncoder.encode(request.getNewPassword()));
        userRepository.save(user);
        return "Şifre güncellendi";
    }
}