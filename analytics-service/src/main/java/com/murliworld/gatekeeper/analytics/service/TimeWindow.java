package com.murliworld.gatekeeper.analytics.service;

import org.springframework.http.HttpStatus;
import org.springframework.web.server.ResponseStatusException;

import java.time.Duration;
import java.time.Instant;

public record TimeWindow (Instant from, Instant to){

    // Defaults to "the last 24 hours" and rejects silly ranges
    public static TimeWindow of(Instant from, Instant to) {
        Instant end = (to == null) ? Instant.now() : to;
        Instant start = (from == null) ? end.minus(Duration.ofHours(24)) : from;

        if (!start.isBefore(end)) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "'from' must be before 'to'");
        }
        if (Duration.between(start, end).toDays() > 31) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Time range cannot exceed 31 days");
        }
        return new TimeWindow(start, end);
    }

}
