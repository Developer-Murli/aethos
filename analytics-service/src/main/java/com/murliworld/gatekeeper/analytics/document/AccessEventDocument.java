package com.murliworld.gatekeeper.analytics.document;

import com.murliworld.gatekeeper.analytics.event.AccessEventMessage;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;
import org.springframework.data.annotation.Id;
import org.springframework.data.mongodb.core.mapping.Document;

import java.time.Instant;

@Getter
@Setter
@NoArgsConstructor
@Document(collection = "access_events")
public class AccessEventDocument {

    @Id
    private String eventId;          // stored as MongoDB's _id, so duplicates are impossible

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

    public static AccessEventDocument from(AccessEventMessage message) {
        AccessEventDocument document = new AccessEventDocument();
        document.setEventId(message.getEventId());
        document.setCorrelationId(message.getCorrelationId());
        document.setOrganizationId(message.getOrganizationId());
        document.setRouteId(message.getRouteId());
        document.setMethod(message.getMethod());
        document.setPath(message.getPath());
        document.setOutcome(message.getOutcome());
        document.setStatusCode(message.getStatusCode());
        document.setDurationMs(message.getDurationMs());
        document.setRateLimited(message.isRateLimited());
        document.setIdempotencyReplayed(message.isIdempotencyReplayed());
        document.setOccurredAt(message.getOccurredAt());
        return document;
    }

}
