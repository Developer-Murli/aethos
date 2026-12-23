package com.murliworld.gatekeeper.analytics.service;

import com.murliworld.gatekeeper.analytics.document.AccessEventDocument;
import com.murliworld.gatekeeper.analytics.dto.DurationStats;
import com.murliworld.gatekeeper.analytics.dto.OutcomeCount;
import com.murliworld.gatekeeper.analytics.dto.RouteStats;
import com.murliworld.gatekeeper.analytics.dto.SummaryResponse;
import org.springframework.data.domain.Sort;
import org.springframework.data.mongodb.core.MongoTemplate;
import org.springframework.data.mongodb.core.aggregation.Aggregation;
import org.springframework.data.mongodb.core.aggregation.ConditionalOperators;
import org.springframework.data.mongodb.core.query.Criteria;
import org.springframework.data.mongodb.core.query.Query;
import org.springframework.stereotype.Service;

import java.util.List;

@Service
public class StatsService {

    private final MongoTemplate mongoTemplate;

    public StatsService(MongoTemplate mongoTemplate) {
        this.mongoTemplate = mongoTemplate;
    }

    public SummaryResponse summary(Long organizationId, TimeWindow window) {
        long total = count(organizationId, window, null);
        long successful = count(organizationId, window, Criteria.where("statusCode").gte(200).lt(400));
        long clientErrors = count(organizationId, window, Criteria.where("statusCode").gte(400).lt(500));
        long serverErrors = count(organizationId, window, Criteria.where("statusCode").gte(500));
        long rateLimited = count(organizationId, window, Criteria.where("rateLimited").is(true));
        long replays = count(organizationId, window, Criteria.where("idempotencyReplayed").is(true));

        DurationStats durations = durationStats(organizationId, window);

        return new SummaryResponse(window.from(), window.to(), total, successful, clientErrors,
                serverErrors, rateLimited, replays,
                round(durations.getAvgDurationMs()), durations.getMaxDurationMs());
    }

    public List<OutcomeCount> outcomes(Long organizationId, TimeWindow window) {
        Aggregation aggregation = Aggregation.newAggregation(
                Aggregation.match(criteria(organizationId, window)),
                Aggregation.group("outcome").count().as("count"),
                Aggregation.project("count").and("outcome").previousOperation(),
                Aggregation.sort(Sort.Direction.DESC, "count"));

        return mongoTemplate.aggregate(aggregation, AccessEventDocument.class, OutcomeCount.class)
                .getMappedResults();
    }

    // Slowest routes first. Needs ONE organization: route identity = organization + routeId
    public List<RouteStats> slowestRoutes(long organizationId, TimeWindow window, int limit) {
        Criteria criteria = criteria(organizationId, window).and("routeId").ne(null);

        Aggregation aggregation = Aggregation.newAggregation(
                Aggregation.match(criteria),
                Aggregation.group("routeId")
                        .count().as("requests")
                        .avg("durationMs").as("avgDurationMs")
                        .max("durationMs").as("maxDurationMs")
                        .sum(ConditionalOperators
                                .when(Criteria.where("statusCode").gte(500)).then(1).otherwise(0))
                        .as("serverErrors"),
                Aggregation.project("requests", "avgDurationMs", "maxDurationMs", "serverErrors")
                        .and("routeId").previousOperation(),
                Aggregation.sort(Sort.Direction.DESC, "avgDurationMs"),
                Aggregation.limit(limit));

        List<RouteStats> routes = mongoTemplate
                .aggregate(aggregation, AccessEventDocument.class, RouteStats.class)
                .getMappedResults();

        routes.forEach(route -> route.setAvgDurationMs(round(route.getAvgDurationMs())));
        return routes;
    }

    // ---------- helpers ----------

    // Always builds a fresh Criteria (they are mutable, so never reuse one object)
    private Criteria criteria(Long organizationId, TimeWindow window) {
        Criteria criteria = Criteria.where("occurredAt").gte(window.from()).lt(window.to());
        if (organizationId != null) {
            criteria = criteria.and("organizationId").is(organizationId);
        }
        return criteria;
    }

    private long count(Long organizationId, TimeWindow window, Criteria extra) {
        Criteria base = criteria(organizationId, window);
        Query query = new Query(extra == null ? base : new Criteria().andOperator(base, extra));
        return mongoTemplate.count(query, AccessEventDocument.class);
    }

    private DurationStats durationStats(Long organizationId, TimeWindow window) {
        Aggregation aggregation = Aggregation.newAggregation(
                Aggregation.match(criteria(organizationId, window)),
                Aggregation.group()
                        .avg("durationMs").as("avgDurationMs")
                        .max("durationMs").as("maxDurationMs"));

        DurationStats result = mongoTemplate
                .aggregate(aggregation, AccessEventDocument.class, DurationStats.class)
                .getUniqueMappedResult();

        return result == null ? new DurationStats() : result;   // no events: zeros
    }

    private double round(double value) {
        return Math.round(value * 10.0) / 10.0;
    }
}