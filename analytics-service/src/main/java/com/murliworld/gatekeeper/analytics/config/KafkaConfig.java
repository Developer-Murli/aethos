package com.murliworld.gatekeeper.analytics.config;

import org.apache.kafka.clients.admin.NewTopic;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.kafka.config.TopicBuilder;
import org.springframework.kafka.listener.DefaultErrorHandler;
import org.springframework.util.backoff.FixedBackOff;

@Configuration
public class KafkaConfig {

    // Both services declare the topic, so it exists whichever service starts first
    @Bean
    public NewTopic gatewayAccessTopic(@Value("${gateway.kafka.access-topic}") String topic) {
        return TopicBuilder.name(topic).partitions(3).replicas(1).build();
    }

    // If something fails (for example MongoDB is down), retry every 3 seconds forever
    // instead of dropping the event. Kafka keeps the events safely meanwhile.
    @Bean
    public DefaultErrorHandler kafkaErrorHandler() {
        return new DefaultErrorHandler(new FixedBackOff(3000L, FixedBackOff.UNLIMITED_ATTEMPTS));
    }


}
