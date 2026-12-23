package com.murliworld.gatekeeper.gateway.model;

import com.murliworld.gatekeeper.gateway.dto.GatewayRoute;
import lombok.AllArgsConstructor;
import lombok.Getter;
import org.springframework.web.util.pattern.PathPattern;

@Getter
@AllArgsConstructor
public class CompiledRoute {

    private GatewayRoute gatewayRoute;
    private PathPattern pathPattern; // like matched route's PathPattern from DB - /foodfast/orders/**
    private String sourcePathPrefix; // like requested endpoint's prefix -

    //example : route is - localhost:8081/foodfast/orders --> (Gateway route for redirection to target server)
    // so SourcePathPrefix - /foodfast/orders
}
