package com.aft.compact.repository;

import com.aft.compact.entity.TestRunStep;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;
import java.util.List;

@Repository
public interface TestRunStepRepository extends JpaRepository<TestRunStep, Long> {
    List<TestRunStep> findByTestRunIdOrderByStepOrder(Long testRunId);
}
