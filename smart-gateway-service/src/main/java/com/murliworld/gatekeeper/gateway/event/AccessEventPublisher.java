package com.murliworld.gatekeeper.gateway.event;

import jakarta.annotation.PreDestroy;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.kafka.core.KafkaTemplate;
import org.springframework.stereotype.Component;
import tools.jackson.databind.ObjectMapper;

import java.util.concurrent.ArrayBlockingQueue;
import java.util.concurrent.RejectedExecutionException;
import java.util.concurrent.ThreadPoolExecutor;
import java.util.concurrent.TimeUnit;

@Component
@Slf4j
public class AccessEventPublisher {

    private final KafkaTemplate<String, String> kafkaTemplate;
    private final ObjectMapper objectMapper;
    private final String topic;

    // ONE background thread + a bounded queue of 10,000 events.
    // The request thread only puts the event in the queue; it never waits for Kafka.
    private final ThreadPoolExecutor executor = new ThreadPoolExecutor(
            1, 1, 0L, TimeUnit.MILLISECONDS,
            new ArrayBlockingQueue<>(10_000),
            runnable -> {
                Thread thread = new Thread(runnable, "access-event-publisher");
                thread.setDaemon(true);
                return thread;
            });

    public AccessEventPublisher(KafkaTemplate<String, String> kafkaTemplate,
                                ObjectMapper objectMapper,
                                @Value("${gateway.kafka.access-topic}") String topic) {
        this.kafkaTemplate = kafkaTemplate;
        this.objectMapper = objectMapper;
        this.topic = topic;
    }

    // Called from the request thread: must be instant and must never throw
    public void publish(AccessEvent event) {
        try {
            executor.execute(() -> send(event));
        } catch (RejectedExecutionException ex) {
            log.warn("Access event queue is full, dropping event {}", event.getEventId());
        }
    }

    // Runs on the background thread
    private void send(AccessEvent event) {
        try {
            String key = event.getOrganizationId() == null
                    ? "unmatched"
                    : event.getOrganizationId() + ":" + event.getRouteId();

            kafkaTemplate.send(topic, key, objectMapper.writeValueAsString(event))
                    .whenComplete((result, ex) -> {
                        if (ex != null) {
                            log.warn("Access event {} was not delivered: {}",
                                    event.getEventId(), ex.getMessage());
                        }
                    });
        } catch (Exception ex) {
            log.warn("Could not publish access event {}", event.getEventId(), ex);
        }
    }

    @PreDestroy
    public void shutdown() {
        executor.shutdown();
    }

}
