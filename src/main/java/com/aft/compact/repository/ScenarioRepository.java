package com.aft.compact.repository;

import com.aft.compact.entity.Scenario;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface ScenarioRepository extends JpaRepository<Scenario, Long> {

    @EntityGraph(attributePaths = {"steps"})
    List<Scenario> findAll();

    @EntityGraph(attributePaths = {"steps"})
    Optional<Scenario> findById(Long id);


    @EntityGraph(attributePaths = {"steps"})
    List<Scenario> findTop5ByOrderByIdDesc();
}