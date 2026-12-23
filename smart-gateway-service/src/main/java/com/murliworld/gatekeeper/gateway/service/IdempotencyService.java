package com.murliworld.gatekeeper.gateway.service;

import com.murliworld.gatekeeper.gateway.dto.GatewayRoute;
import com.murliworld.gatekeeper.gateway.exception.GatewayPolicyException;
import com.murliworld.gatekeeper.gateway.model.ForwardedResponse;
import com.murliworld.gatekeeper.gateway.model.IdempotencyRecord;
import jakarta.servlet.http.HttpServletRequest;
import lombok.extern.slf4j.Slf4j;
import org.springframework.data.redis.core.StringRedisTemplate;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import tools.jackson.databind.ObjectMapper;

import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.time.Duration;
import java.util.ArrayList;
import java.util.Base64;
import java.util.HexFormat;
import java.util.LinkedHashMap;
import java.util.Map;
import java.util.Optional;
import java.util.List;
import java.util.regex.Pattern;

@Slf4j
@Service
public class IdempotencyService {

    private static final String KEY_HEADER = "Idempotency-Key";
    private static final Pattern VALID_KEY = Pattern.compile("^[A-Za-z0-9_.:-]{1,128}$");
    private static final Duration COMPLETED_TTL = Duration.ofHours(24);
    private static final int MAX_STORED_BODY_BYTES = 512 * 1024;

    private final StringRedisTemplate redisTemplate;
    private final ObjectMapper objectMapper;

    public IdempotencyService(StringRedisTemplate redisTemplate, ObjectMapper objectMapper) {
        this.redisTemplate = redisTemplate;
        this.objectMapper = objectMapper;
    }

    // 1. The client must send a usable key
    public String requireKey(HttpServletRequest request) {
        String key = request.getHeader(KEY_HEADER);
        if (key == null || key.isBlank()) {
            throw new GatewayPolicyException(HttpStatus.BAD_REQUEST,
                    "Idempotency-Key header is required for this route", "IDEMPOTENCY_KEY_MISSING");
        }
        if (!VALID_KEY.matcher(key).matches()) {
            throw new GatewayPolicyException(HttpStatus.BAD_REQUEST,
                    "Idempotency-Key must be 1-128 characters: letters, digits, _ . : -",
                    "IDEMPOTENCY_KEY_INVALID");
        }
        return callerScope(request) + ":" + key;
    }

    // 2. A hash that identifies "this exact request"
    public String fingerprint(HttpServletRequest request, byte[] body) {
        try {
            MessageDigest digest = MessageDigest.getInstance("SHA-256");
            String query = request.getQueryString() == null ? "" : request.getQueryString();
            String head = request.getMethod() + "\n" + request.getRequestURI() + "\n" + query + "\n";
            digest.update(head.getBytes(StandardCharsets.UTF_8));
            digest.update(body);
            return HexFormat.of().formatHex(digest.digest());
        } catch (NoSuchAlgorithmException ex) {
            throw new IllegalStateException(ex);
        }
    }

    // 3. Empty  -> we claimed the key, go and forward.
    //    Present -> a finished response to replay.
    //    (Duplicates still running, or reused keys, throw 409 / 422.)
    public Optional<ForwardedResponse> begin(GatewayRoute route, String key, String fingerprint) {
        String redisKey = redisKey(route, key);
        try {

            // SET key value NX EX ttl: atomic "create only if it does not exist yet"
            //Checking-->  is KEY already exists or not,
            // if not --> so create a redis key with processing fingerprint with TTL with true res
            // then send empty response --> now ready to send request to backend service

            Boolean claimed = redisTemplate.opsForValue().setIfAbsent(
                    redisKey, toJson(IdempotencyRecord.processing(fingerprint)), processingTtl(route));

            if (Boolean.TRUE.equals(claimed)) {
                return Optional.empty();
            }

            // if claimed is false --> that means key is already exists so fetch the existing JSON of that KEY

            String existingJson = redisTemplate.opsForValue().get(redisKey);
            if (existingJson == null) {
                // expired in the tiny gap between our two calls
                throw new GatewayPolicyException(HttpStatus.CONFLICT,
                        "Please retry the request", "IDEMPOTENCY_CONFLICT");
            }

            IdempotencyRecord existing = objectMapper.readValue(existingJson, IdempotencyRecord.class);

            if (!fingerprint.equals(existing.getFingerprint())) {
                throw new GatewayPolicyException(HttpStatus.UNPROCESSABLE_CONTENT,
                        "Idempotency-Key was already used with a different request",
                        "IDEMPOTENCY_KEY_REUSED");
            }
            if ("PROCESSING".equals(existing.getState())) {
                throw new GatewayPolicyException(HttpStatus.CONFLICT,
                        "A request with this Idempotency-Key is still being processed",
                        "IDEMPOTENCY_IN_PROGRESS");
            }
            return Optional.of(toResponse(existing));

        } catch (GatewayPolicyException ex) {
            throw ex;
        } catch (Exception ex) {
            // Redis problem like Redis is DOWN: fail closed, as the rate limiter does
            throw new GatewayPolicyException(HttpStatus.SERVICE_UNAVAILABLE,
                    "Idempotency check is temporarily unavailable", "POLICY_UNAVAILABLE");
        }
    }

    // 4. Target answered with success: save the answer for 24 hours
    public void complete(GatewayRoute route, String key, String fingerprint, ForwardedResponse forwarded) {
        if (forwarded.getBody().length > MAX_STORED_BODY_BYTES) {
            release(route, key);   // too big to store, so don't pretend we did
            return;
        }
        try {
            IdempotencyRecord record = new IdempotencyRecord();
            record.setState("COMPLETED");
            record.setFingerprint(fingerprint);
            record.setStatus(forwarded.getStatus());

            Map<String, List<String>> headers = new LinkedHashMap<>();
            forwarded.getHeaders().forEach((name, values) -> headers.put(name, new ArrayList<>(values)));
            record.setHeaders(headers);
            record.setBodyBase64(Base64.getEncoder().encodeToString(forwarded.getBody()));

            redisTemplate.opsForValue().set(redisKey(route, key), toJson(record), COMPLETED_TTL);
        } catch (Exception ex) {
            // The target already did the work. Still return the real response to the client.
            // Worst case: the key stays PROCESSING until its short TTL expires.
            log.warn("Could not save idempotent response for key {}", key, ex);
        }
    }

    // 5. The attempt failed: remove our claim so the client can retry
    public void release(GatewayRoute route, String key) {
        try {
            redisTemplate.delete(redisKey(route, key));
        } catch (Exception ex) {
            log.warn("Could not release idempotency key {}", key, ex);
        }
    }

    // ---------- helpers ----------

    // Organization + route + key, so two tenants can use the same key without clashing
    private String redisKey(GatewayRoute route, String key) {
        return "gateway:idem:" + route.getOrganizationId() + ":" + route.getRouteId() + ":" + key;
    }

    // NEW helper
    private String callerScope(HttpServletRequest request) {
        String auth = request.getHeader(HttpHeaders.AUTHORIZATION);
        if (auth == null || auth.isBlank()) {
            return "anon";
        }
        try {
            MessageDigest digest = MessageDigest.getInstance("SHA-256");
            String hex = HexFormat.of().formatHex(digest.digest(auth.getBytes(StandardCharsets.UTF_8)));
            return hex.substring(0, 32);   // 128 bits is plenty to avoid collisions
        } catch (NoSuchAlgorithmException ex) {
            throw new IllegalStateException(ex);
        }
    }

    // Must outlive the route timeout, otherwise the claim could vanish while still forwarding
    // For Processing State : The TTL should be double of timeoutMs
    // for Success/Completed State : the TTL should be 24hours
    private Duration processingTtl(GatewayRoute route) {
        int timeoutMs = route.getResponseTimeoutMs() == null ? 5000 : route.getResponseTimeoutMs();
        return Duration.ofMillis(Math.max(30_000L, timeoutMs * 2L));
    }

    private String toJson(IdempotencyRecord record) {
        return objectMapper.writeValueAsString(record);
    }

    private ForwardedResponse toResponse(IdempotencyRecord record) {
        HttpHeaders headers = new HttpHeaders();
        record.getHeaders().forEach((name, values) -> values.forEach(v -> headers.add(name, v)));
        return new ForwardedResponse(record.getStatus(), headers,
                Base64.getDecoder().decode(record.getBodyBase64()));
    }
}