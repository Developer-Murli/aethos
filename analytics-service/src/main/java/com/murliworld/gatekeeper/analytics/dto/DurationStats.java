package com.murliworld.gatekeeper.analytics.dto;

import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

@Getter
@Setter
@NoArgsConstructor
public class DurationStats {   //  (used inside the service only)

    private double avgDurationMs;
    private long maxDurationMs;

}
