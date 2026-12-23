package com.murliworld.gatekeeper.analytics.event;

import lombok.AllArgsConstructor;
import lombok.Getter;
import lombok.Setter;

import java.time.Instant;

@Getter
@Setter
@AllArgsConstructor
public class AccessEventMessage {

    private String eventId;
    private String correlationId;
    private Long organizationId;
    private String routeId;
    private String method;
    private String path;
    private String outcome;
    private int statusCode;
    private long durationMs;
    private boolean rateLimited;
    private boolean idempotencyReplayed;
    private Instant occurredAt;

}
