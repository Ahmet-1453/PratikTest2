package com.aft.compact.controller;

import com.aft.compact.entity.Scenario;
import com.aft.compact.entity.TestStep;
import com.aft.compact.repository.ScenarioRepository;
import com.aft.compact.repository.TestRunRepository;
import jakarta.persistence.EntityManager;
import jakarta.persistence.PersistenceContext;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;
import java.util.Optional;

@RestController
@RequestMapping("/api/scenarios")
public class ScenarioController {

    @PersistenceContext
    private EntityManager entityManager;

    @Autowired
    private TestRunRepository testRunRepository;

    @Autowired
    private ScenarioRepository scenarioRepository;

    @Autowired
    private com.aft.compact.service.TestRunnerService testRunnerService;

    @PostMapping("/create")
    public ResponseEntity<?> createScenario(@RequestBody Scenario scenario) {
        try {
            scenarioRepository.save(scenario);
            return ResponseEntity.ok("Senaryo başarıyla kaydedildi!");
        } catch (Exception e) {
            return ResponseEntity.internalServerError().body("Hata: " + e.getMessage());
        }
    }

    @GetMapping("/list")
    public ResponseEntity<?> getAllScenarios() {
        try {
            List<Scenario> allScenarios = scenarioRepository.findAll();
            return ResponseEntity.ok(allScenarios);
        } catch (Exception e) {
            return ResponseEntity.internalServerError().body("Hata: " + e.getMessage());
        }
    }

    @DeleteMapping("/delete/{id}")
    @Transactional
    public ResponseEntity<?> deleteScenario(@PathVariable Long id) {
        try {
            Optional<Scenario> scenarioOpt = scenarioRepository.findById(id);
            if (!scenarioOpt.isPresent()) {
                return ResponseEntity.status(HttpStatus.NOT_FOUND).body("Senaryo bulunamadı!");
            }

            entityManager.createQuery("delete from TestRun tr where tr.scenario.id = :scenarioId")
                    .setParameter("scenarioId", id)
                    .executeUpdate();

            scenarioRepository.delete(scenarioOpt.get());
            return ResponseEntity.ok("Senaryo başarıyla silindi!");
        } catch (DataIntegrityViolationException e) {
            return ResponseEntity.status(HttpStatus.CONFLICT)
                    .body("Senaryo silinemedi: ilişkili kayıtlar nedeniyle veri bütünlüğü hatası.");
        } catch (Exception e) {
            return ResponseEntity.internalServerError().body("Hata: " + e.getMessage());
        }
    }

    @PostMapping("/run/{id}")
    public ResponseEntity<?> runScenario(@PathVariable Long id) {
        try {
            java.util.concurrent.CompletableFuture<String> futureReport = testRunnerService.runScenerio(id);
            String resultReport = futureReport.get();
            return ResponseEntity.ok(resultReport);
        } catch (Exception e) {
            return ResponseEntity.internalServerError().body("Test Motoru Hatası: " + e.getMessage());
        }
    }

    // ✅ DÜZELTME: successfulRuns ve failedRuns artık DB'den gerçek değeri okuyor
    @GetMapping("/dashboard-stats")
    public ResponseEntity<?> getDashboardStats() {
        long totalScenarios = scenarioRepository.count();
        long successfulRuns = testRunRepository.countByIsSuccess(true);
        long failedRuns = testRunRepository.countByIsSuccess(false);
        List<Scenario> recentScenarios = scenarioRepository.findTop5ByOrderByIdDesc();

        Map<String, Object> response = new java.util.HashMap<>();
        response.put("totalScenarios", totalScenarios);
        response.put("successfulRuns", successfulRuns);
        response.put("failedRuns", failedRuns);

        List<Map<String, Object>> recentList = new java.util.ArrayList<>();
        for (Scenario s : recentScenarios) {
            Map<String, Object> map = new java.util.HashMap<>();
            map.put("id", s.getId());
            map.put("scenarioName", s.getScenarioName());
            map.put("stepCount", s.getSteps().size());
            recentList.add(map);
        }
        response.put("recentScenarios", recentList);

        return ResponseEntity.ok(response);
    }

    @GetMapping("/{id}")
    public ResponseEntity<?> getScenarioById(@PathVariable Long id) {
        Optional<Scenario> scenario = scenarioRepository.findById(id);
        if (scenario.isPresent()) {
            return ResponseEntity.ok(scenario.get());
        } else {
            return ResponseEntity.status(HttpStatus.NOT_FOUND).body("Senaryo bulunamadı!");
        }
    }

    @PutMapping("/{id}/steps")
    public ResponseEntity<?> updateScenarioSteps(@PathVariable Long id, @RequestBody List<TestStep> updatedSteps) {
        try {
            Optional<Scenario> scenarioOpt = scenarioRepository.findById(id);
            if (!scenarioOpt.isPresent()) {
                return ResponseEntity.status(HttpStatus.NOT_FOUND).body("Senaryo bulunamadı!");
            }

            Scenario scenario = scenarioOpt.get();
            scenario.getSteps().clear();
            scenario.getSteps().addAll(updatedSteps);
            scenarioRepository.save(scenario);

            return ResponseEntity.ok("Adımlar başarıyla kaydedildi!");
        } catch (Exception e) {
            return ResponseEntity.internalServerError().body("Error: " + e.getMessage());
        }
    }
}