package com.aft.compact.entity;

import jakarta.persistence.*;
import lombok.Data;

@Data
@Entity
@Table(name = "test_run_steps")
public class TestRunStep {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne
    @JoinColumn(name = "test_run_id")
    private TestRun testRun;

    private Integer stepOrder;
    private String action;
    private String target;
    private String value;
    private boolean success;
    private String errorMessage;
    private Long durationMs;
}
