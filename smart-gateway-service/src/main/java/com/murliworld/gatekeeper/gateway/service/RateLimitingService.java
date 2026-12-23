package com.murliworld.gatekeeper.gateway.service;

import com.murliworld.gatekeeper.gateway.dto.GatewayRoute;
import com.murliworld.gatekeeper.gateway.exception.GatewayPolicyException;
import com.murliworld.gatekeeper.gateway.model.RateLimitResult;
import org.springframework.data.redis.core.StringRedisTemplate;
import org.springframework.data.redis.core.script.DefaultRedisScript;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;

import java.util.Collections;

@Service
public class RateLimitingService {

    private static final long WINDOW_SECONDS=60;

    private final StringRedisTemplate redisTemplate;
    private final DefaultRedisScript<String> rateLimitScript;

    public RateLimitingService(StringRedisTemplate redisTemplate){
        this.redisTemplate=redisTemplate;

        this.rateLimitScript=new DefaultRedisScript<String>();
        this.rateLimitScript.setResultType(String.class);
        this.rateLimitScript.setScriptText(
                "local current = redis.call('INCR', KEYS[1]); " +
                        "if current == 1 then redis.call('EXPIRE', KEYS[1], ARGV[1]); end; " +
                        "local ttl = redis.call('TTL', KEYS[1]); " +
                        "return tostring(current) .. ':' .. tostring(ttl); " );

    }


    public RateLimitResult check(GatewayRoute route, String clientIp){

        if(route.getRequestsPerMinute() == null){
            return RateLimitResult.skipped();
        }
        // Creating KEY for specific unique user/client in Redis
        String key = "gateway:rate:" + route.getOrganizationId() +":"+ route.getRouteId() + ":" +
                clientIp.replace(':', '_');


        try {

            String result = redisTemplate.execute(rateLimitScript,
                    Collections.singletonList(key), String.valueOf(WINDOW_SECONDS));
            // result --> ex - 2:19 --> 2nd Request & 19 minutes Remaining to reset the KEY
            // Reset Means :  if Key is Expired i.e. -> 0 sec left from 60sec
            // so redis will delete that KEY Automatically and
            // then if new request will come so it will create Brand new KEY

            // in case of redis is failed so return null or not data so - throw RATE LIMITING unavailable
            if(result == null || !result.contains(":")){
                throw unavailable();
            }

            String[] values = result.split(":");
            long current = Long.parseLong(values[0]);
            // using Math.max() for handle Edge case :
            // --> if 0 sec left so that's not good to send so if at least 1 sec remains so it sounds meaningful
            long ttl = Math.max(Long.parseLong(values[1]), 1);

            long limit = route.getRequestsPerMinute();

            // WHY Math.max(limit-current , 0) :
            //--> if  limit = 5, current = 6 so 5-6 = -1 so remaining can not be in -1 no of request left
            // so by default in case of negative, I put 0 request left
            return new RateLimitResult(current<=limit, limit,
                    Math.max(limit-current , 0),ttl);

            }catch (GatewayPolicyException exception){
                throw exception;
        }catch (Exception exe){
            throw unavailable();
        }

    }


    // Helper method
    private GatewayPolicyException unavailable(){
        return new GatewayPolicyException(HttpStatus.SERVICE_UNAVAILABLE,
                "Rate limiting is temporarily unavailable", "POLICY_UNAVAILABLE");
    }








}
