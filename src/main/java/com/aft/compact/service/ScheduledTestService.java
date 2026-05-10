package com.aft.compact.service;

import com.aft.compact.entity.ScheduleConfig;
import com.aft.compact.repository.ScheduleConfigRepository;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Service;

import java.time.LocalDateTime;
import java.util.List;

@Service
public class ScheduledTestService {

    private static final Logger logger = LoggerFactory.getLogger(ScheduledTestService.class);

    @Autowired
    private ScheduleConfigRepository scheduleConfigRepository;

    @Autowired
    private TestRunnerService testRunnerService;

    @Scheduled(fixedRate = 60_000)
    public void checkAndRunScheduledTests() {

        List<ScheduleConfig> dueConfigs =
                scheduleConfigRepository.findByActiveTrueAndNextRunAtBefore(LocalDateTime.now());

        if (dueConfigs.isEmpty()) {
            return;
        }

        logger.info("==============================================");
        logger.info("🕒 [SCHEDULER] {} senaryo için sıra geldi, koşum başlıyor...", dueConfigs.size());
        logger.info("==============================================");

        for (ScheduleConfig config : dueConfigs) {
            Long scenarioId = config.getScenario().getId();
            String scenarioName = config.getScenario().getScenarioName();

            try {
                logger.info("▶️ [SCHEDULER] Başlatılıyor → #{} '{}' | Mod: {} | Ayar: {}",
                        scenarioId, scenarioName, config.getScheduleMode(), getConfigLabel(config));


                testRunnerService.runScenerioWithTrigger(scenarioId, "OTOMATİK").get();

                config.setLastRunAt(LocalDateTime.now());
                config.setNextRunAt(calculateNextRun(config));
                scheduleConfigRepository.save(config);

                logger.info("✅ [SCHEDULER] BAŞARILI → #{} | Sonraki koşum: {}",
                        scenarioId, config.getNextRunAt());

            } catch (Exception e) {
                logger.error("❌ [SCHEDULER] BAŞARISIZ → #{}, Hata: {}", scenarioId, e.getMessage());

                config.setLastRunAt(LocalDateTime.now());
                config.setNextRunAt(calculateNextRun(config));
                scheduleConfigRepository.save(config);
            }
        }

        logger.info("🏁 [SCHEDULER] Döngü tamamlandı.");
        logger.info("==============================================");
    }

    public LocalDateTime calculateNextRun(ScheduleConfig config) {
        if ("DAILY".equals(config.getScheduleMode())) {
            try {
                String[] parts = config.getDailyTime().split(":");
                int hour = Integer.parseInt(parts[0]);
                int minute = Integer.parseInt(parts[1]);
                LocalDateTime next = LocalDateTime.now()
                        .plusDays(1)
                        .withHour(hour)
                        .withMinute(minute)
                        .withSecond(0)
                        .withNano(0);
                return next;
            } catch (Exception e) {
                return LocalDateTime.now().plusHours(24);
            }
        } else {
            int minutes = (config.getIntervalMinutes() != null && config.getIntervalMinutes() > 0)
                    ? config.getIntervalMinutes()
                    : 60;
            return LocalDateTime.now().plusMinutes(minutes);
        }
    }

    private String getConfigLabel(ScheduleConfig config) {
        if ("DAILY".equals(config.getScheduleMode())) {
            return "Günlük " + config.getDailyTime();
        }
        return "Her " + config.getIntervalMinutes() + " dakikada bir";
    }
}