package com.murliworld.gatekeeper.management.event;

import lombok.AllArgsConstructor;
import lombok.Getter;

import java.time.LocalDateTime;

@Getter
@AllArgsConstructor
public class GatewayConfigurationChangeEvent {

    // Here We are declaring the Data or properties called as event
    // that we want to send or publish in - Kafka

    private String eventId;
    private String eventType;
    private String changeType;
    private Long organizationId;
    private String routeId;
    private Long configurationVersion;
    private LocalDateTime occurredAt;





}
