package com.aft.compact.repository;

import com.aft.compact.entity.TestRun;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

@Repository
public interface TestRunRepository extends JpaRepository<TestRun, Long> {

    // DÜZELTME: countBySuccess yerine JPQL sorgusu — alan adı ne olursa olsun çalışır
    @Query("SELECT COUNT(t) FROM TestRun t WHERE t.isSuccess = :isSuccess")
    long countByIsSuccess(@Param("isSuccess") boolean isSuccess);
}