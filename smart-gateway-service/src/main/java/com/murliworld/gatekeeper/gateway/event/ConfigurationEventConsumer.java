package com.murliworld.gatekeeper.gateway.event;

import com.murliworld.gatekeeper.gateway.service.GatewayConfigurationLoader;
import org.springframework.kafka.annotation.KafkaListener;
import org.springframework.stereotype.Component;

@Component
public class ConfigurationEventConsumer {

    private final GatewayConfigurationLoader configurationLoader;

    public ConfigurationEventConsumer(GatewayConfigurationLoader configurationLoader){
        this.configurationLoader=configurationLoader;

    }
// Consumer can consume event from Kafka by
// @KafkaListener Annotation with Topic Name and Consumer groupID
@KafkaListener(topics = "${gateway.kafka.configuration-topic}",
                    groupId = "${gateway.kafka.configuration-group}")
public void configurationChanged(String event){

    System.out.println("Gateway configuration notification received " + event);
    configurationLoader.refresh();

    System.out.println("Gateway configuration updated " + event);

}


//4 Step-  Execution Flow

//1. Bean Creation (@Component): On startup,
// the Spring IoC container creates a singleton object of ConfigurationEventConsumer.

//2. Thread Setup (@KafkaListener): Spring Kafka framework scans the bean, finds @KafkaListener,
// and starts a background listener thread (ConcurrentMessageListenerContainer)
// subscribed to your topic and group ID.

//3. Polling: The background thread continuously asks the Kafka broker for new messages on that topic.

//4. Method Invocation: When a message arrives, Spring fetches it, deserializes it into a String,
// and uses Java Reflection to invoke configurationChanged(event) on your IoC bean.



}
