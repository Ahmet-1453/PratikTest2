package com.aft.compact.entity;

import jakarta.persistence.*;
import lombok.Data;
import java.time.LocalDateTime;

// 8. HAFTA HEDEFİ — Kullanıcının serbestçe belirlediği zamanlama ayarları
@Data
@Entity
@Table(name = "schedule_configs")
public class ScheduleConfig {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @OneToOne
    @JoinColumn(name = "scenario_id", unique = true)
    private Scenario scenario;

    @Column(nullable = false)
    private String scheduleMode = "INTERVAL";


    private Integer intervalMinutes = 60;


    private String dailyTime = "03:00";

    private boolean active = false;

    private LocalDateTime lastRunAt;

    private LocalDateTime nextRunAt;
}