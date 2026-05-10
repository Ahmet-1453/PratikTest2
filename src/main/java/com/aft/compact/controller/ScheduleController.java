package com.aft.compact.controller;

import com.aft.compact.entity.Scenario;
import com.aft.compact.entity.ScheduleConfig;
import com.aft.compact.repository.ScenarioRepository;
import com.aft.compact.repository.ScheduleConfigRepository;
import com.aft.compact.service.ScheduledTestService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.Optional;

@RestController
@RequestMapping("/api/schedules")
public class ScheduleController {

    @Autowired
    private ScheduleConfigRepository scheduleConfigRepository;

    @Autowired
    private ScenarioRepository scenarioRepository;

    @Autowired
    private ScheduledTestService scheduledTestService;


    @GetMapping("/all")
    public ResponseEntity<?> getAllSchedules() {
        List<ScheduleConfig> all = scheduleConfigRepository.findAll();
        List<Map<String, Object>> result = new java.util.ArrayList<>();
        for (ScheduleConfig c : all) {
            Map<String, Object> item = new java.util.HashMap<>();
            item.put("id", c.getId());
            item.put("scenarioId", c.getScenario().getId());
            item.put("scenarioName", c.getScenario().getScenarioName());
            item.put("scheduleMode", c.getScheduleMode());
            item.put("intervalMinutes", c.getIntervalMinutes());
            item.put("dailyTime", c.getDailyTime());
            item.put("active", c.isActive());
            item.put("lastRunAt", c.getLastRunAt() != null ? c.getLastRunAt().toString() : null);
            item.put("nextRunAt", c.getNextRunAt() != null ? c.getNextRunAt().toString() : null);
            result.add(item);
        }
        return ResponseEntity.ok(result);
    }

    @GetMapping("/scenarios")
    public ResponseEntity<?> getAllScenarios() {
        java.util.List<com.aft.compact.entity.Scenario> scenarios = scenarioRepository.findAll();
        java.util.List<java.util.Map<String, Object>> result = new java.util.ArrayList<>();
        for (com.aft.compact.entity.Scenario s : scenarios) {
            java.util.Map<String, Object> item = new java.util.HashMap<>();
            item.put("id", s.getId());
            item.put("scenarioName", s.getScenarioName());
            result.add(item);
        }
        return ResponseEntity.ok(result);
    }

   @GetMapping("/{scenarioId}")
   public ResponseEntity<?> getSchedule(@PathVariable Long scenarioId) {
       Optional<ScheduleConfig> config = scheduleConfigRepository.findByScenarioId(scenarioId);
       if (config.isPresent()) {
           ScheduleConfig c = config.get();
           Map<String, Object> resp = new HashMap<>();
           resp.put("scheduleMode", c.getScheduleMode());
           resp.put("intervalMinutes", c.getIntervalMinutes());
           resp.put("dailyTime", c.getDailyTime());
           resp.put("active", c.isActive());
           resp.put("lastRunAt", c.getLastRunAt() != null ? c.getLastRunAt().toString() : null);
           resp.put("nextRunAt", c.getNextRunAt() != null ? c.getNextRunAt().toString() : null);
           return ResponseEntity.ok(resp);
       }
       Map<String, Object> def = new HashMap<>();
       def.put("scheduleMode", "INTERVAL");
       def.put("intervalMinutes", 60);
       def.put("dailyTime", "03:00");
       def.put("active", false);
       return ResponseEntity.ok(def);
   }

   @PostMapping("/{scenarioId}")
    public ResponseEntity<?> saveSchedule(@PathVariable Long scenarioId, @RequestBody Map<String, Object> body) {

       try {
           Scenario scenario = scenarioRepository.findById(scenarioId).orElseThrow(() -> new RuntimeException("Senaryo bulunamadı"));

           ScheduleConfig config = scheduleConfigRepository.findByScenarioId(scenarioId).orElse(new ScheduleConfig());

           config.setScenario(scenario);
           config.setScheduleMode((String) body.getOrDefault("scheduleMode", "INTERVAL"));
           config.setActive(Boolean.TRUE.equals(body.get("active")));

           Object intervalObj = body.get("intervalMinutes");
           if (intervalObj != null) {
               int minutes = Integer.parseInt(intervalObj.toString());

               config.setIntervalMinutes(Math.max(1, minutes));
           }

           String dailyTime = (String) body.getOrDefault("dailyTime", "03:00");
           config.setDailyTime(dailyTime);

           if (config.isActive()) {
               config.setNextRunAt(scheduledTestService.calculateNextRun(config));
           } else {
               config.setNextRunAt(null);
           }

           scheduleConfigRepository.save(config);

           Map<String, Object> result = new HashMap<>();
           result.put("message", "Zamanlama kaydedildi ✅");
           result.put("nextRunAt", config.getNextRunAt() != null ? config.getNextRunAt().toString() : null);
           return ResponseEntity.ok(result);
       } catch (Exception e) {
           return ResponseEntity.internalServerError().body("Hata: " + e.getMessage());
       }
    }
}