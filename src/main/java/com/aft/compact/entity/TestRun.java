package com.aft.compact.entity;

import jakarta.persistence.*;
import lombok.Data;
import java.time.LocalDateTime;

@Data
@Entity
public class TestRun {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne
    @JoinColumn(name = "scenario_id" , nullable = false)
    private Scenario scenario;

    private LocalDateTime runDate;
    private Long durationInSeconds;
    private boolean isSuccess;

    @Column(columnDefinition = "TEXT")
    private String aiAnalysisResult;

    @Column(columnDefinition = "TEXT")
    private String errorMessage;

    @Column(columnDefinition = "TEXT")
    private String screenshotBase64;

    private String triggeredBy = "MANUEL";
}