package com.murliworld.gatekeeper.management.event;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.kafka.core.KafkaTemplate;
import org.springframework.stereotype.Component;
import org.springframework.transaction.event.TransactionPhase;
import org.springframework.transaction.event.TransactionalEventListener;
import tools.jackson.databind.ObjectMapper;

@Component
public class GatewayConfigurationKafkaPublisher {

    private final KafkaTemplate<String, String> kafkaTemplate;
    private final ObjectMapper objectMapper;
    private final String topic;

    public GatewayConfigurationKafkaPublisher(KafkaTemplate<String, String> kafkaTemplate,
                                              ObjectMapper objectMapper,
                                              @Value("${gateway.kafka.configuration-topic}") String topic){
        this.kafkaTemplate = kafkaTemplate;
        this.objectMapper = objectMapper;
        this.topic = topic;

    }

    // that @TransactionEventListener Listen a particular Transaction only
    // unless that one transaction become commit

    // when we push any event into a specific topic in the KAFKA we must have to provide Topic NAME and KEY
    // so here we have added Topic NAME as Configurable in .prop file
    // key is - creating inside this method


    @TransactionalEventListener(phase = TransactionPhase.AFTER_COMMIT)
    public void publish(GatewayConfigurationChangeEvent event){

        // KEY : for strict message ordering by routing all updates in same key to same Kafka partition
        // preventing old config overridden by new configuration
        // if KEY already exists it checks and do changes for that key's topic otherwise override same ket and topic data
        String key = event.getOrganizationId() + ":" +
                (event.getRouteId() == null ? "organization" : event.getRouteId());

        // here we can't directly pass that event in the object or json format
        // we need to convert that object into String format i.e. - serialization object --> String

        try {
            kafkaTemplate.send(topic, key, objectMapper.writeValueAsString(event))
                    .whenComplete((result, exception) ->{} );

        }catch (Exception exception){
            System.out.println("Could not create Gateway configuration event " + event.getEventId());
        }

    }







}
