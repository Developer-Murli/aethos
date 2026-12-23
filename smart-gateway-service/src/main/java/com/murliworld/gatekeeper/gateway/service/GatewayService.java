package com.murliworld.gatekeeper.gateway.service;

import com.murliworld.gatekeeper.gateway.event.AccessEvent;
import com.murliworld.gatekeeper.gateway.event.AccessEventPublisher;
import com.murliworld.gatekeeper.gateway.exception.GatewayPolicyException;
import com.murliworld.gatekeeper.gateway.model.CompiledRoute;
import com.murliworld.gatekeeper.gateway.dto.GatewayErrorResponse;
import com.murliworld.gatekeeper.gateway.dto.GatewayRoute;
import com.murliworld.gatekeeper.gateway.model.ForwardedResponse;
import com.murliworld.gatekeeper.gateway.model.RateLimitResult;
import jakarta.servlet.http.HttpServletRequest;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.stereotype.Service;
import tools.jackson.databind.ObjectMapper;

import java.io.IOException;
import java.nio.charset.StandardCharsets;
import java.time.Instant;
import java.time.LocalDateTime;
import java.util.Arrays;
import java.util.Optional;
import java.util.UUID;

@Service
public class GatewayService {

    private final RouteRegistry routeRegistry;
    private final ObjectMapper objectMapper;
    private final RateLimitingService rateLimitingService;
    private final ProxyService proxyService;
    private final IdempotencyService idempotencyService;
    private final AccessEventPublisher accessEventPublisher;
    public GatewayService(RouteRegistry routeRegistry, ObjectMapper objectMapper,
                          RateLimitingService rateLimitingService,
                          ProxyService proxyService,
                          IdempotencyService idempotencyService,
                          AccessEventPublisher accessEventPublisher){
        this.routeRegistry=routeRegistry;
        this.objectMapper=objectMapper;
        this.rateLimitingService=rateLimitingService;
        this.proxyService=proxyService;
        this.idempotencyService=idempotencyService;
        this.accessEventPublisher=accessEventPublisher;
    }


    public ResponseEntity<byte[]> handle(HttpServletRequest request){

        long startedAt = System.nanoTime();

        String outcome = "GATEWAY_ERROR";
        int statusCode = HttpStatus.INTERNAL_SERVER_ERROR.value();
        boolean rateLimited = false;
        boolean idempotencyReplayed= false;

        Long organizationId = null;
        String routeId = null;


        HttpHeaders policyHeaders = new HttpHeaders();

        String correlationId = correlationId(request);

        try {
            //1. CompiledRoute for incoming request.

            Optional<CompiledRoute> matchesRoute =routeRegistry.find(request.getRequestURI());
            // ex- if request url is like --> localhost:8081/foodfast/orders/101
            // so URI will be --> /foodfast/orders/101

            if(matchesRoute.isEmpty()){
                outcome = "ROUTE_NOT_FOUND";
                statusCode = HttpStatus.NOT_FOUND.value();
                return error(HttpStatus.NOT_FOUND, "No active route matches this request",
                        correlationId, null);
            }
            CompiledRoute compiledRoute = matchesRoute.get();
            GatewayRoute route = compiledRoute.getGatewayRoute();

            organizationId= route.getOrganizationId();
            routeId=route.getRouteId();

            if(!route.getAllowedMethods().contains(request.getMethod())){
                outcome="METHOD_NOT_ALLOWED";
                statusCode=HttpStatus.METHOD_NOT_ALLOWED.value();
                HttpHeaders headers = new HttpHeaders();
                headers.set(HttpHeaders.ALLOW, String.join(", ", route.getAllowedMethods()));

                return error(HttpStatus.METHOD_NOT_ALLOWED, "Http method is not allowed for this Route" ,
                        correlationId, headers);
            }

            // To Get request client device IP Address : use request.getRemoteAddr() method
            //2. To find RateLimiting rules and apply it --> Checking RateLimiting
            RateLimitResult rateLimit = rateLimitingService.check(route, request.getRemoteAddr());
            policyHeaders= rateLimitHeaders(rateLimit);

            if (!rateLimit.isAllowed()){

                rateLimited=true;
                outcome="RATE_LIMITED";
                statusCode=HttpStatus.TOO_MANY_REQUESTS.value();

                policyHeaders.set(HttpHeaders.RETRY_AFTER, String.valueOf(rateLimit.getRetryAfterSeconds()));

                return error(HttpStatus.TOO_MANY_REQUESTS, "Rate limit exceeded",
                        correlationId, policyHeaders);
            }

            byte[] body = readBody(request);

            //3. Idempotency Check

            boolean idempotent = route.isIdempotencyEnabled() && "POST".equals(request.getMethod());
            String idempotencyKey = null;
            String fingerprint = null;

            if (idempotent){

                idempotencyKey = idempotencyService.requireKey(request);
                fingerprint = idempotencyService.fingerprint(request, body);

                // check if request + key is not present --> so create key in Redis and
                // return nothing and must forward req to target server
                // if Present so --> forward response from Redis
                // Not send request to the Target Service
                Optional<ForwardedResponse> replay = idempotencyService.begin(route, idempotencyKey, fingerprint);

                if(replay.isPresent()){
                    ForwardedResponse saved = replay.get();
                    saved.getHeaders().set("Idempotent-Replayed", "true");
                    statusCode= saved.getStatus();
                    outcome = "IDEMPOTENCY_REPLAYED";
                    idempotencyReplayed=true;
                    return toResponseEntity(saved, policyHeaders, correlationId);
                }
                // otherwise we now own the claim and must forward


            }





            // We are Performing here The reverse Proxy forwarding to the target
            // during forwarding if server is DOWN or SLOW - timeout reached or any RuntimeException will come
            // where that was not able to connect to the server so
            // if Idempotency is TRUE -->
            // i will release the processing lock and delete the KEY in Redis for user retry
            ForwardedResponse forwarded;

            try {
                forwarded= proxyService.forward(request, compiledRoute, body, correlationId);
            }catch (RuntimeException exc){

                if (idempotent){

                    idempotencyService.release(route, idempotencyKey);    // timeout / unreachable: allow retry

                }
                throw exc;

            }

            // 5. Save (or drop) the idempotency claim BEFORE we add per-request headers
            //    to forwarded.getHeaders(), because we don't want those stored.
            if (idempotent) {
                if (forwarded.getStatus() >= 200 && forwarded.getStatus() < 300) {
                    idempotencyService.complete(route, idempotencyKey, fingerprint, forwarded);
                } else {
                    idempotencyService.release(route, idempotencyKey);
                }
            }


            statusCode = forwarded.getStatus();
            outcome = statusCode >= 500 ? "TARGET_ERROR" : "FORWARDED";

            // keeping the rate limit  headers --> (X-RateLimit-Limit / Remaining) with response

            return toResponseEntity(forwarded, policyHeaders, correlationId);


        }catch(GatewayPolicyException ex){

            outcome=ex.getOutcome();
            statusCode=ex.getStatus().value();
            return error(ex.getStatus(), ex.getMessage(), correlationId, null);

        }finally {
            long durationMs = (System.nanoTime()-startedAt)/1_000_000;

            // Publishing the event in the Kafka
            accessEventPublisher.publish(AccessEvent.builder()
                    .eventId(UUID.randomUUID().toString())
                    .correlationId(correlationId)
                    .organizationId(organizationId)
                    .routeId(routeId)
                    .method(request.getMethod())
                    .path(request.getRequestURI())      // path only: never the query string
                    .outcome(outcome)
                    .statusCode(statusCode)
                    .durationMs(durationMs)
                    .rateLimited(rateLimited)
                    .idempotencyReplayed(idempotencyReplayed)
                    .occurredAt(Instant.now())
                    .build());
        }

    }


    //helper methods

    private byte[] readBody(HttpServletRequest request){
        try {
            return request.getInputStream().readAllBytes();

        }catch (IOException exc){
            throw new GatewayPolicyException(HttpStatus.BAD_REQUEST,
                    "Could not read request body", "BAD_REQUEST");
        }

    }

    public String correlationId(HttpServletRequest request){
        String correlationId = request.getHeader("X-Correlation-ID");
        if(correlationId == null || correlationId.trim().isEmpty()){
            return UUID.randomUUID().toString();
        }
        return correlationId;
    }

    public ResponseEntity<byte[]> error(HttpStatus status,
                                        String message,
                                        String correlationId,
                                        HttpHeaders additionHeaders){
        GatewayErrorResponse response = new GatewayErrorResponse(status.value(), message,
                correlationId, LocalDateTime.now());

        HttpHeaders headers = additionHeaders == null ? new HttpHeaders() : additionHeaders;
        headers.setContentType(MediaType.APPLICATION_JSON);
        headers.set("X-Correlation-ID", correlationId);

        return ResponseEntity.status(status)
                .headers(headers)
                .body(objectMapper.writeValueAsString(response).getBytes(StandardCharsets.UTF_8));
        }




        public HttpHeaders rateLimitHeaders(RateLimitResult rateLimitResult){
        HttpHeaders headers = new HttpHeaders();
        if (rateLimitResult.getLimit()>0){
            headers.set("X-RateLimit-Limit", String.valueOf(rateLimitResult.getLimit()));
            headers.set("X-RateLimit-Remaining", String.valueOf(rateLimitResult.getRemaining()));
        }
        return headers;
        }

        // Adding the Rate limiting and other headers (from policyHeaders) in Forwarded Response Header

    private ResponseEntity<byte[]> toResponseEntity(ForwardedResponse forwarded,
                                                    HttpHeaders policyHeaders, String correlationId) {
        HttpHeaders headers = forwarded.getHeaders();
        policyHeaders.forEach((name, values) -> values.forEach(v -> headers.add(name, v)));
        headers.set("X-Correlation-ID", correlationId);
        return ResponseEntity.status(forwarded.getStatus()).headers(headers).body(forwarded.getBody());
    }


}
