package com.aft.compact.controller;

import com.aft.compact.service.SelfTestService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.time.LocalDateTime;
import java.time.format.DateTimeFormatter;
import java.util.*;

@RestController
@RequestMapping("/api/self-test")
public class SelfTestController {

    @Autowired
    private SelfTestService selfTestService;

    private static final List<Map<String, Object>> history = new ArrayList<>();

    @GetMapping("/run")
    public ResponseEntity<Map<String, Object>> run() {
        Map<String, Object> result = selfTestService.runSelfTest();

        result.put("runAt", LocalDateTime.now()
                .format(DateTimeFormatter.ofPattern("dd.MM.yyyy HH:mm:ss")));

        history.add(0, result);
        if (history.size() > 20) history.remove(history.size() - 1);

        return "SUCCESS".equals(result.get("status"))
                ? ResponseEntity.ok(result)
                : ResponseEntity.internalServerError().body(result);
    }

    @GetMapping("/history")
    public ResponseEntity<List<Map<String, Object>>> getHistory() {
        return ResponseEntity.ok(history);
    }
}