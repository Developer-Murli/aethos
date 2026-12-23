package com.murliworld.gatekeeper.analytics.dto;

import lombok.AllArgsConstructor;
import lombok.Getter;

import java.time.Instant;


@Getter
@AllArgsConstructor
public class SummaryResponse {

    private Instant from;
    private Instant to;
    private long totalRequests;
    private long successful;         // status 200-399
    private long clientErrors;       // status 400-499 (includes 429 rate limits)
    private long serverErrors;       // status 500+
    private long rateLimited;
    private long idempotencyReplays;
    private double avgDurationMs;
    private long maxDurationMs;

}
