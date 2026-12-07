package com.friendship.controller;

import java.time.Instant;
import java.util.Map;
import javax.sql.DataSource;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/health")
@RequiredArgsConstructor
public class HealthController {

    private final DataSource dataSource;

    @GetMapping
    public ResponseEntity<Map<String, Object>> health() {
        boolean dbReachable = false;
        try (var conn = dataSource.getConnection()) {
            dbReachable = conn.isValid(2);
        } catch (Exception ignored) {
            dbReachable = false;
        }
        return ResponseEntity.ok(Map.of(
                "status", dbReachable ? "UP" : "DEGRADED",
                "service", "friendship-backend",
                "database", dbReachable ? "UP" : "DOWN",
                "timestamp", Instant.now()
        ));
    }
}
