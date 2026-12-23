package com.murliworld.gatekeeper.analytics.config;

import com.murliworld.gatekeeper.analytics.document.AccessEventDocument;
import lombok.extern.slf4j.Slf4j;
import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.data.domain.Sort;
import org.springframework.data.mongodb.core.MongoTemplate;
import org.springframework.data.mongodb.core.index.Index;
import org.springframework.data.mongodb.core.index.IndexOperations;
import org.springframework.stereotype.Component;

import java.time.Duration;

@Slf4j
@Component
public class MongoIndexInitializer implements ApplicationRunner {

    private final MongoTemplate mongoTemplate;

    public MongoIndexInitializer(MongoTemplate mongoTemplate) {
        this.mongoTemplate = mongoTemplate;
    }

    @Override
    public void run(ApplicationArguments args) {
        try {
            IndexOperations indexOps = mongoTemplate.indexOps(AccessEventDocument.class);

            indexOps.createIndex(new Index()
                    .on("organizationId", Sort.Direction.ASC)
                    .on("occurredAt", Sort.Direction.DESC)
                    .named("org_time"));

            indexOps.createIndex(new Index()
                    .on("occurredAt", Sort.Direction.ASC)
                    .expire(Duration.ofDays(30))
                    .named("ttl_30_days"));
        } catch (Exception ex) {
            log.warn("Could not create MongoDB indexes (is MongoDB running?): {}", ex.getMessage());
        }
    }

}
