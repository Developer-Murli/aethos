package com.murliworld.gatekeeper.gateway.event;

import lombok.Builder;
import lombok.Getter;

import java.time.Instant;

@Getter
@Builder
public class AccessEvent {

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
