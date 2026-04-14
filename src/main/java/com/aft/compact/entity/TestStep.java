package com.aft.compact.entity;

import jakarta.persistence.*;
import lombok.Data;

@Data
@Entity
public class TestStep {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    private Integer stepOrder;
    private String action;
    private String target;
    private String value;
}