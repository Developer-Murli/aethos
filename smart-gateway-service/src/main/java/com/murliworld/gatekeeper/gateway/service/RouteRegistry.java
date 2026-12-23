package com.murliworld.gatekeeper.gateway.service;

import com.murliworld.gatekeeper.gateway.model.CompiledRoute;
import com.murliworld.gatekeeper.gateway.dto.GatewayRoute;
import org.springframework.http.server.PathContainer;
import org.springframework.stereotype.Service;
import org.springframework.web.util.pattern.PathPattern;
import org.springframework.web.util.pattern.PathPatternParser;

import java.util.*;
import java.util.concurrent.atomic.AtomicReference;

@Service
public class RouteRegistry {

    private final PathPatternParser parser = new PathPatternParser();

    private final AtomicReference<List<CompiledRoute>> routes=
            new AtomicReference<>(Collections.emptyList());

    // Atomic Behavior -

    // changes should work as single unit like completely All or nothing
    // in case of any exception will occur during changing the Routes


    // Method to save that GatewayRoutes configuration in AtomicReference of List<CompiledRoute>
    public void replaceAll(List<GatewayRoute> gatewayRoutes){

        List<CompiledRoute> compiledRoutes = new ArrayList<>();

        if(gatewayRoutes != null){
            for (GatewayRoute route : gatewayRoutes){
                PathPattern pattern = parser.parse(route.getPathPattern());
                compiledRoutes.add(new CompiledRoute(route,
                        pattern,
                        sourcePrefix(route.getPathPattern()) ));
            }
        }

        // Now All Compiled Routes are Available
        // Problem : they all are unarranged without specificity
        // like should be closeTo routes of requested route to all Compiled Routes

        // Example :
        // user requested route is --> /localhost:8081/foodfast/orders : in smart-gateway-service

        // Arranged in more specific format (SPECIFICITY) : example -->  in List of each Compiled Route

        // /foodfast/orders/**     --> more Specific route
        // /foodfast/payment
        // /foodfast/login
        // /foodfast/**            --> General routes

        // /quickshop/orders/**    --> again more specific
        // /quickshop/login
        // /quickshop/**           --> General Routes

        // Sorting/arranging routes by SPECIFICITY

        Collections.sort(compiledRoutes, new Comparator<CompiledRoute>() {
            @Override
            public int compare(CompiledRoute first, CompiledRoute second) {
                return PathPattern.SPECIFICITY_COMPARATOR.compare(
                        first.getPathPattern(), second.getPathPattern()
                );
            }
        });
        // I will update the Whole AtomicReference of List<CompiledRoute>
        // not modify the Existing current List<CompiledRoute>

        routes.set(Collections.unmodifiableList(compiledRoutes));

    }

    //Helper methods
    private String sourcePrefix(String pathPattern){
        if(pathPattern.endsWith("/**")){
            return pathPattern.substring(0, pathPattern.length()-3);
        }
        return pathPattern;

    }

    // Fetching Matches Complied route by requestPath

    public Optional<CompiledRoute> find(String requestPath){
        PathContainer path = PathContainer.parsePath(requestPath);

        for(CompiledRoute route : routes.get()){
            if(route.getPathPattern().matches(path)){
                return Optional.of(route);
            }

        }
        return Optional.empty();

    }







}
