package com.murliworld.gatekeeper.analytics.controller;

import com.murliworld.gatekeeper.analytics.dto.OutcomeCount;
import com.murliworld.gatekeeper.analytics.dto.RouteStats;
import com.murliworld.gatekeeper.analytics.dto.SummaryResponse;
import com.murliworld.gatekeeper.analytics.service.StatsService;
import com.murliworld.gatekeeper.analytics.service.TenantScopeResolver;
import com.murliworld.gatekeeper.analytics.service.TimeWindow;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.server.ResponseStatusException;

import java.time.Instant;
import java.util.List;

@RestController
@RequestMapping("/api/analytics")
public class StatsController {

    private final StatsService statsService;
    private final TenantScopeResolver scopeResolver;

    public StatsController(StatsService statsService, TenantScopeResolver scopeResolver) {
        this.statsService = statsService;
        this.scopeResolver = scopeResolver;
    }

    @GetMapping("/summary")
    public SummaryResponse summary(@AuthenticationPrincipal Jwt jwt,
                                   @RequestParam(required = false) Long organizationId,
                                   @RequestParam(required = false) Instant from,
                                   @RequestParam(required = false) Instant to) {
        Long scope = scopeResolver.resolve(jwt, organizationId);
        return statsService.summary(scope, TimeWindow.of(from, to));
    }

    @GetMapping("/outcomes")
    public List<OutcomeCount> outcomes(@AuthenticationPrincipal Jwt jwt,
                                       @RequestParam(required = false) Long organizationId,
                                       @RequestParam(required = false) Instant from,
                                       @RequestParam(required = false) Instant to) {
        Long scope = scopeResolver.resolve(jwt, organizationId);
        return statsService.outcomes(scope, TimeWindow.of(from, to));
    }

    @GetMapping("/routes")
    public List<RouteStats> routes(@AuthenticationPrincipal Jwt jwt,
                                   @RequestParam(required = false) Long organizationId,
                                   @RequestParam(required = false) Instant from,
                                   @RequestParam(required = false) Instant to,
                                   @RequestParam(defaultValue = "10") int limit) {
        Long scope = scopeResolver.resolve(jwt, organizationId);
        if (scope == null) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST,
                    "organizationId is required for per-route statistics");
        }
        int safeLimit = Math.max(1, Math.min(limit, 50));
        return statsService.slowestRoutes(scope, TimeWindow.of(from, to), safeLimit);
    }
}