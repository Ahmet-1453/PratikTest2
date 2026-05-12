package com.aft.compact.repository;

import com.aft.compact.entity.Tag;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;
import java.util.List;

@Repository
public interface TagRepository extends JpaRepository<Tag, Long> {
    List<Tag> findByScenarioId(Long scenarioId);
    void deleteByScenarioId(Long scenarioId);
}
