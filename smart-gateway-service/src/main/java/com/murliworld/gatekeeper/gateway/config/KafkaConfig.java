package com.murliworld.gatekeeper.gateway.config;

import org.apache.kafka.clients.admin.NewTopic;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.kafka.config.TopicBuilder;

@Configuration
public class KafkaConfig {

    // building Kafka topic by using Bean configuration --> for Event Consumption
    @Bean
    public NewTopic gatewayConfigurationTopic(
            @Value("${gateway.kafka.configuration-topic}") String topic){
        return TopicBuilder.name(topic).partitions(1).replicas(1).build();
    }


    // Building Topic --> For Access Event Publishing

    @Bean
    public NewTopic gatewayAccessTopic(@Value("${gateway.kafka.access-topic}") String topic) {
        // 3 partitions so the Analytics consumer group can later share the work
        return TopicBuilder.name(topic).partitions(3).replicas(1).build();
    }




}
