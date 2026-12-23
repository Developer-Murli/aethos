package com.murliworld.gatekeeper.analytics.dto;

import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

@Setter
@Getter
@NoArgsConstructor
public class RouteStats {

    private String routeId;
    private long requests;
    private double avgDurationMs;
    private long maxDurationMs;
    private long serverErrors;
}
