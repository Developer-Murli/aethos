package com.murliworld.gatekeeper.gateway.service;

import com.murliworld.gatekeeper.gateway.dto.GatewayRoute;
import com.murliworld.gatekeeper.gateway.exception.GatewayPolicyException;
import com.murliworld.gatekeeper.gateway.model.CompiledRoute;
import com.murliworld.gatekeeper.gateway.model.ForwardedResponse;
import jakarta.servlet.http.HttpServletRequest;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpMethod;
import org.springframework.http.HttpStatus;
import org.springframework.http.client.JdkClientHttpRequestFactory;
import org.springframework.stereotype.Service;
import org.springframework.web.client.ResourceAccessException;
import org.springframework.web.client.RestClient;
import org.springframework.web.client.RestClientException;

import java.net.SocketTimeoutException;
import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpTimeoutException;
import java.time.Duration;
import java.util.Enumeration;
import java.util.Locale;
import java.util.Set;
import java.util.concurrent.ConcurrentHashMap;
import java.util.concurrent.ConcurrentMap;

@Service
public class ProxyService {

    private final HeaderRuleService headerRuleService;

    public ProxyService(HeaderRuleService headerRuleService){

        this.headerRuleService=headerRuleService;

    }


    // During Gateway request to --> Target Server : Headers That should not be forwarded to the Target Server
    // Because these are restricted(Forbidden) headers from users it is Automatically Added by a Browser/Postman/httpClient itself
    // And These Restricted Headers will be added by Browser/httpclient for specific one Hop(TCP Connection or Socket)
    // for another hop/TCP Socket Connection what will be always different(Unique)
    // so we should not be copied these restricted headers in any one hop to another hop as it is
    // which always added by Browser/postman/httpclient

    // These header rules describe one Network Hop(TCP socket Connection) only, a Proxy must never pass them on
    private static final Set<String> HOP_BY_HOP = Set.of("connection", "keep-alive", "proxy-authenticate",
            "proxy-authorization", "te", "trailer", "transfer-encoding", "upgrade");

    // Extra request headers we must not copy (Http Client will recompute these itself)
    private static final Set<String> SKIPPED_REQUEST = Set.of("host", "content-length", "expect");

    // One shared connection pool for all routes and Http/1.1 only
    private final HttpClient httpClient = HttpClient.newBuilder()
            .version(HttpClient.Version.HTTP_1_1)
            .connectTimeout(Duration.ofSeconds(2))
            .build();

    // One RestClient per distinct timeout value (bcs a client timeout is fixed when it is build)
    // i.e. we create every new RestClient for every unique timeout value
    private final ConcurrentMap<Integer, RestClient> clientsByTimeout = new ConcurrentHashMap<>();

    public ForwardedResponse forward(HttpServletRequest request, CompiledRoute compiledRoute,
                                     byte[] body, String correlationId){

        GatewayRoute gatewayRoute = compiledRoute.getGatewayRoute();
        URI targetUri = buildTargetUri(request,compiledRoute);
        HttpHeaders outgoing = buildRequestHeaders(request, gatewayRoute, correlationId);

        try {

            RestClient.RequestBodySpec spec = clientFor(gatewayRoute.getResponseTimeoutMs())
                    .method(HttpMethod.valueOf(request.getMethod()))
                    .uri(targetUri)
                    .headers(h-> outgoing.forEach((name, values)-> values.forEach(v->h.add(name, v))));

            if(body.length > 0){
                spec.body(body);
            }

            return spec.exchange((req, res)->{
                HttpHeaders responseHeaders = new HttpHeaders();
                res.getHeaders().forEach((name, values)->{
                    if(!HOP_BY_HOP.contains(name.toLowerCase()) && !"content-length".equalsIgnoreCase(name)){
                        values.forEach(v->responseHeaders.add(name, v));
                    }
                });

                // Applying Response header rules -->
                // Note : Response header rule should not Apply unless we get the Response from the Target server
                // because this exchange() Res method body section will execute after getting the Res from target server
                // otherwise that will not execute
                headerRuleService.applyResponseRules(responseHeaders, gatewayRoute.getHeaderRules());

                return new ForwardedResponse(res.getStatusCode().value(),
                        responseHeaders, res.getBody().readAllBytes());
            });


        }catch (ResourceAccessException ex){

            // if Target is too Slow --> 504 Gateway Timeout
            if(isTimeOut(ex)){
                throw new GatewayPolicyException(HttpStatus.GATEWAY_TIMEOUT,
                        "Target service did not respond in time", "TARGET_TIMEOUT");

            }
            // if Target is down, refuses --> 502 Bad Gateway
            throw new GatewayPolicyException(HttpStatus.BAD_GATEWAY,
                    "Target service is unreachable", "TARGET_UNREACHABLE");
        }catch (RestClientException ex){
            throw new GatewayPolicyException( HttpStatus.BAD_GATEWAY,
                    "Could not forward the request", "TARGET_ERROR");
        }

    }


    // helper methods

    private URI buildTargetUri(HttpServletRequest request, CompiledRoute compiledRoute){

        GatewayRoute gatewayRoute= compiledRoute.getGatewayRoute();

        // if suppose /foodfast/orders/101 so minus /foodfast/orders = /101
        String remaining = request.getRequestURI().substring(compiledRoute.getSourcePathPrefix().length());

        String base = stripTrailingSlash(gatewayRoute.getTargetBaseUrl());
        String prefix = stripTrailingSlash(gatewayRoute.getTargetPathPrefix());
        String query = request.getQueryString();

        // Building Target Url
        String url = base + prefix + remaining + (query == null ? "" : "?" + query);

        try {
            return URI.create(url);
        }catch (IllegalArgumentException exc){
            throw new GatewayPolicyException(HttpStatus.BAD_REQUEST,
                    "Request path or query contains invalid characters", "BAD_REQUEST");
        }

    }

    public HttpHeaders buildRequestHeaders(HttpServletRequest request, GatewayRoute route, String correlationId){

        HttpHeaders headers = new HttpHeaders();
        Enumeration<String> names = request.getHeaderNames();

        while(names.hasMoreElements()){

            String name = names.nextElement();
            String lower = name.toLowerCase();

            if(HOP_BY_HOP.contains(lower) || SKIPPED_REQUEST.contains(lower)){

                continue;

            }
            Enumeration<String> values = request.getHeaders(name);
            while (values.hasMoreElements()){
                headers.add(name, values.nextElement());
            }

        }

        // Tenant Rule First : before forwarding the user/client's request to target service
        headerRuleService.applyRequestRules(headers, route.getHeaderRules());

        // Telling to the target who the real client is :
        String previous = request.getHeader("X-Forwarded-For");
        String clientIp = request.getRemoteAddr();

        headers.set("X-Forwarded-For", previous == null ? clientIp : previous + ", " + clientIp );
        headers.set("X-Forwarded-Host", request.getHeader("Host") == null ? "" : request.getHeader("Host"));
        headers.set("X-Forwarded-Proto", request.getScheme());
        headers.set("X-Correlation-ID", correlationId);

        return headers;
    }

    private RestClient clientFor(Integer timeoutMs){
        int timeout = (timeoutMs == null || timeoutMs <= 0) ? 5000 : timeoutMs;
        return clientsByTimeout.computeIfAbsent(timeout, ms -> {
            JdkClientHttpRequestFactory factory = new JdkClientHttpRequestFactory(httpClient);
            factory.setReadTimeout(Duration.ofMillis(ms));
            return RestClient.builder().requestFactory(factory).build();
        });

    }


    // The timeout exception is usually wrapped, so getting the cause chain
    private boolean isTimeOut(Throwable ex){
        for (Throwable t = ex; t !=null ; t = t.getCause()){
            if(t instanceof HttpTimeoutException || t instanceof SocketTimeoutException){
                return true;
            }

        }
        return false;

    }


    private String stripTrailingSlash(String value){

        return value.endsWith("/") ? value.substring(0, value.length()-1) : value;

    }







}
