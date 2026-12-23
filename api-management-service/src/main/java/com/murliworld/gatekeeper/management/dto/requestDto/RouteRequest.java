package com.murliworld.gatekeeper.management.dto.requestDto;

import jakarta.validation.Valid;
import jakarta.validation.constraints.*;
import lombok.Getter;
import lombok.Setter;

import java.util.ArrayList;
import java.util.HashSet;
import java.util.List;
import java.util.Set;

@Getter
@Setter
public class RouteRequest {

    @NotBlank
    @Size(max = 100)
    private String routeId; // --> orders

    @NotBlank
    @Size(max = 200)
    private String name;   // --> FoodFast Orders

    @NotBlank
    @Size(max = 500)
    private String pathPattern; // --> /foodfast/orders/**

    @NotBlank
    @Size(max = 1000)
    private String targetBaseUrl; // --> http://localhost:8093

    @NotBlank
    @Size(max = 500)
    private String targetPathPrefix;  // --> /orders

    @Min(1)
    private Integer requestsPerMinute;

    @NotNull
    @Min(1)
    private Integer responseTimeoutMs;


    private boolean idempotencyEnabled;
    private boolean active;

    @NotEmpty
    private Set<@NotBlank String> allowedMethods = new HashSet<>();

    @NotNull
    private List<@Valid HeaderRuleRequest> headerRules = new ArrayList<HeaderRuleRequest>();



}
