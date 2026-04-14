package com.aft.compact.controller;

import com.aft.compact.entity.TestRun;
import com.aft.compact.repository.TestRunRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/test-runs")
public class TestRunController {

    @Autowired
    private TestRunRepository testRunRepository;

    @GetMapping("/history")
    public ResponseEntity<List<TestRun>> getTestHistory() {
        List<TestRun> history = testRunRepository.findAll();
        return ResponseEntity.ok(history);
    }

    @GetMapping("/{id}")
    public ResponseEntity<?> getTestRunDetail(@PathVariable Long id) {
        TestRun testRun = testRunRepository.findById(id).orElse(null);
        if (testRun == null) {
            return ResponseEntity.status(404).body("Koşum Kaydı Bulunamadı.");
        }
        return ResponseEntity.ok(testRun);
    }
}