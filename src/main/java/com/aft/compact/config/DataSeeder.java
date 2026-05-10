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

        if (userRepository.findByEmail("hasan.oguz@akgun.com.tr").isEmpty()) {
            User admin = User.builder()
                    .username("hasan_oguz")
                    .email("hasan.oguz@akgun.com.tr")
                    .password(passwordEncoder.encode("144453"))
                    .role("ADMIN")
                    .build();
            userRepository.save(admin);
            System.out.println("✅ ADMIN oluşturuldu: hasan.oguz@akgun.com.tr");
        } else {
            userRepository.findByEmail("hasan.oguz@akgun.com.tr").ifPresent(u -> {
                if (!"ADMIN".equals(u.getRole())) {
                    u.setRole("ADMIN");
                    userRepository.save(u);
                    System.out.println("🔧 ADMIN rolü düzeltildi");
                } else {
                    System.out.println("✓ ADMIN mevcut: hasan.oguz@akgun.com.tr");
                }
            });
        }
    }
}