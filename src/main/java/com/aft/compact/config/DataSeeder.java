package com.aft.compact.config;

import com.aft.compact.entity.User;
import com.aft.compact.repository.UserRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.boot.CommandLineRunner;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;

@Component
@RequiredArgsConstructor
public class DataSeeder implements CommandLineRunner {

    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;

    @Override
    public void run(String... args) throws Exception {
        String testEmail = "oguzhasan2004@gmail.com";
        String testPassword = "123456";

        if (userRepository.findByEmail(testEmail).isEmpty()) {
            User testUser = User.builder()
                    .username("oguz_hasan")
                    .email(testEmail)
                    .password(passwordEncoder.encode(testPassword))
                    .role("ADMIN")
                    .build();
            userRepository.save(testUser);
            System.out.println("✅ Test kullanıcısı başarıyla oluşturuldu: " + testEmail);
        } else {
            System.out.println("✓ Test kullanıcısı zaten mevcut: " + testEmail);
        }

        createUserIfNotExists("demo@example.com", "demo_user", "demo123", "USER");
    }

    private void createUserIfNotExists(String email, String username, String password, String role) {
        if (userRepository.findByEmail(email).isEmpty()) {
            User user = User.builder()
                    .username(username)
                    .email(email)
                    .password(passwordEncoder.encode(password))
                    .role(role)
                    .build();
            userRepository.save(user);
            System.out.println("✅ Demo kullanıcısı oluşturuldu: " + email);
        }
    }
}