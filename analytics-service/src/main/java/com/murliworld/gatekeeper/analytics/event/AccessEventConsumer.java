package com.murliworld.gatekeeper.analytics.event;


import com.murliworld.gatekeeper.analytics.service.AccessEventIngestService;
import lombok.extern.slf4j.Slf4j;
import org.springframework.kafka.annotation.KafkaListener;
import org.springframework.stereotype.Component;
import tools.jackson.databind.ObjectMapper;

@Component
@Slf4j
public class AccessEventConsumer {

    private final ObjectMapper objectMapper;
    private final AccessEventIngestService ingestService;

    public AccessEventConsumer(ObjectMapper objectMapper, AccessEventIngestService ingestService) {
        this.objectMapper = objectMapper;
        this.ingestService = ingestService;
    }

    // concurrency = 3: three threads, one per partition, sharing the group's work
    @KafkaListener(topics = "${gateway.kafka.access-topic}",
            groupId = "${gateway.kafka.access-group}",
            concurrency = "3")
    public void onAccessEvent(String json) {
        AccessEventMessage message;
        try {
            message = objectMapper.readValue(json, AccessEventMessage.class);
        } catch (Exception ex) {
            // A poison pill can never succeed, so skip it instead of blocking the partition
            log.warn("Skipping unreadable access event: {}", ex.getMessage());
            return;
        }

        // If MongoDB is down this throws, and the error handler retries every 3 seconds
        ingestService.store(message);
    }

}
