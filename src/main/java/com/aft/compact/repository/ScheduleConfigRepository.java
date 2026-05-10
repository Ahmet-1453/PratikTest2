package com.aft.compact.repository;

import com.aft.compact.entity.ScheduleConfig;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;
import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;

@Repository
public interface ScheduleConfigRepository extends JpaRepository<ScheduleConfig, Long> {

    Optional<ScheduleConfig> findByScenarioId(Long scenarioId); // ScheduleController kullanıyor

    List<ScheduleConfig> findByActiveTrue(); // ScheduleController /all endpoint'i kullanıyor

    List<ScheduleConfig> findByActiveTrueAndNextRunAtBefore(LocalDateTime now); // Scheduler motoru kullanıyor
}