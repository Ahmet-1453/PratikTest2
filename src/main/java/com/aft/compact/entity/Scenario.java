package com.aft.compact.entity;

import jakarta.persistence.*;
import com.fasterxml.jackson.annotation.JsonIgnoreProperties;
import lombok.Data;
import java.util.List;

@Data
@Entity
public class Scenario {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    private String scenarioName;

    // JSON Sonsuz Döngü Zırhı
    @OneToMany(cascade = CascadeType.ALL, orphanRemoval = true)
    @JoinColumn(name = "scenario_id")
    @JsonIgnoreProperties("scenario")
    @OrderBy("stepOrder ASC") // 🚀 İŞTE HAYAT KURTARAN KOMUT BURASI! (Adımları sırasına göre dizer)
    private List<TestStep> steps;
}