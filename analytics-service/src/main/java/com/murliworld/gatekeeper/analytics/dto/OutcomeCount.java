package com.murliworld.gatekeeper.analytics.dto;

import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

@Getter
@Setter
@NoArgsConstructor
public class OutcomeCount {

    private String outcome;
    private long count;
}
