package com.murliworld.gatekeeper.management.event;

import org.springframework.context.ApplicationEventPublisher;
import org.springframework.stereotype.Component;
import org.springframework.stereotype.Service;

import java.time.LocalDateTime;
import java.util.UUID;

@Service
public class GatewayConfigurationEventService {

    // Locally Event publishing
    // someone is listening this event and which method is using or publishing that event
    // until that method get commit that event not get publish in Kafka
    // once event listener is listen that method got actually commit properly so after commit
    // that event listener push that event into Kafka

    // Locally event publishing code

    private final ApplicationEventPublisher eventPublisher;

    public GatewayConfigurationEventService(ApplicationEventPublisher eventPublisher){
        this.eventPublisher=eventPublisher;
    }

    public void publish (String changeType, Long organizationId, String routeId,
                         Long configurationVersion){

        GatewayConfigurationChangeEvent changeEvent = new GatewayConfigurationChangeEvent(
                UUID.randomUUID().toString(), "GATEWAY_CONFIGURATION_CHANGE",changeType,
                organizationId, routeId, configurationVersion, LocalDateTime.now()
        );

        eventPublisher.publishEvent(changeEvent);

    }




}
