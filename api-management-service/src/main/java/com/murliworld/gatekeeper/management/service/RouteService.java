package com.murliworld.gatekeeper.management.service;

import com.murliworld.gatekeeper.management.dto.requestDto.HeaderRuleRequest;
import com.murliworld.gatekeeper.management.dto.requestDto.RouteRequest;
import com.murliworld.gatekeeper.management.dto.requestDto.RouteStatusRequest;
import com.murliworld.gatekeeper.management.dto.responseDto.AuditRecordResponse;
import com.murliworld.gatekeeper.management.dto.responseDto.RouteResponse;
import com.murliworld.gatekeeper.management.dto.responseDto.RouteVersionResponse;
import com.murliworld.gatekeeper.management.entity.*;
import com.murliworld.gatekeeper.management.event.GatewayConfigurationEventService;
import com.murliworld.gatekeeper.management.exception.ApiException;
import com.murliworld.gatekeeper.management.repository.ApiRouteRepository;
import com.murliworld.gatekeeper.management.repository.ControlPlaneAuditRecordRepository;
import com.murliworld.gatekeeper.management.repository.RouteConfigurationVersionRepository;
import org.apache.kafka.shaded.com.google.protobuf.Api;
import org.springframework.http.HttpMethod;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import tools.jackson.databind.ObjectMapper;

import java.net.URI;
import java.time.LocalDateTime;
import java.util.*;
import java.util.stream.Collectors;

@Service
public class RouteService {

    private final ApiRouteRepository apiRouteRepository;
    private final TenantContext tenantContext;
    private final RouteConfigurationVersionRepository versionRepository;
    private final ControlPlaneAuditRecordRepository auditRecordRepository;
    private final ObjectMapper objectMapper;
    private final AuditService auditService;
    private final GatewayConfigurationEventService configurationEventService;

    public RouteService(ApiRouteRepository apiRouteRepository,
                        TenantContext tenantContext,
                        RouteConfigurationVersionRepository versionRepository,
                        ObjectMapper objectMapper,
                        AuditService auditService,
                        ControlPlaneAuditRecordRepository auditRecordRepository,
                        GatewayConfigurationEventService configurationEventService){

        this.apiRouteRepository = apiRouteRepository;
        this.tenantContext = tenantContext;
        this.versionRepository=versionRepository;
        this.objectMapper=objectMapper;
        this.auditService=auditService;
        this.auditRecordRepository=auditRecordRepository;
        this.configurationEventService = configurationEventService;
    }

    // Route CRUD service --> for Tenant Admin

    //Create

    @Transactional
    public RouteResponse create(RouteRequest request){

        long startedAt = System.nanoTime();

        Organization organization = tenantContext.getOrganization();
        validate(request, organization);

        //ex. -->  RouteId : /orders so that will not be unique no problems
        // but that /orders must be unique in a specific Organization

        // organizationId + routeId --> will be unique as together
        if (apiRouteRepository.existsByOrganizationIdAndRouteId(organization.getId(), request.getRouteId())){
            throw new ApiException(HttpStatus.CONFLICT, "RouteId is already exists for this organization");
        }

        ApiRoute route = new ApiRoute();
        route.setOrganization(organization);
        route.setConfigurationVersion(1L);
        route.setCreatedAt(LocalDateTime.now());
        apply(route, request);
        apiRouteRepository.save(route);

        saveVersion(route, "CREATED");

        //audit
        auditService.record(organization, "CREATE_ROUTE", "API_ROUTE",
                route.getRouteId(), startedAt, "Route configuration version 1 created");

        //event pushing

        configurationEventService.publish("CREATE", organization.getId(),
                route.getRouteId(),route.getConfigurationVersion());


        return RouteResponse.from(route);

    }

    //READ All

    @Transactional(readOnly = true)
    public List<RouteResponse> findAllForTenant(){
        Organization organization = tenantContext.getOrganization();
        return toResponse(apiRouteRepository.findAllByOrganizationId(organization.getId()));
    }

    // READ one
    @Transactional(readOnly = true)
    public RouteResponse findById(Long id){
        Organization organization = tenantContext.getOrganization();
        return RouteResponse.from(getOwnedRoute(id, organization.getId()));

    }

    @Transactional()
    public RouteResponse update(Long id, RouteRequest request){

        long startedAt = System.nanoTime();
        Organization organization = tenantContext.getOrganization();
        ApiRoute route = getOwnedRoute(id, organization.getId());

        if(!route.getRouteId().equals(request.getRouteId())){
            throw new ApiException(HttpStatus.BAD_REQUEST, "routeId cannot be changed");
        }
        validate(request, organization);

        route.setConfigurationVersion(route.getConfigurationVersion()+1);
        apply(route, request);

        saveVersion(route, "UPDATED");

        //audit
        auditService.record(organization, "UPDATE_ROUTE", "API_ROUTE",
                route.getRouteId(), startedAt, "Route configuration version "
                        + route.getConfigurationVersion() + " created");

        // event publishing
        configurationEventService.publish("UPDATE", organization.getId(),
                route.getRouteId(), route.getConfigurationVersion());

        return RouteResponse.from(route);


    }

    @Transactional
    public RouteResponse changeStatus(Long id , RouteStatusRequest request){
        long startedAt = System.nanoTime();

        Organization organization = tenantContext.getOrganization();
        ApiRoute route = getOwnedRoute(id, organization.getId());

        route.setActive(request.isActive());
        route.setConfigurationVersion(route.getConfigurationVersion()+1);
        route.setUpdatedAt(LocalDateTime.now());

        String changeType = request.isActive() ? "ACTIVATED" : "DEACTIVATED";
        saveVersion(route, changeType);

        //audit
        auditService.record(organization, "UPDATE_ROUTE_STATUS", "API_ROUTE",
                route.getRouteId(), startedAt, "Route configuration version "
                        + route.getConfigurationVersion() + " created");

        // Event pushing
        configurationEventService.publish(changeType, organization.getId(),
                route.getRouteId(), route.getConfigurationVersion());

        return RouteResponse.from(route);


    }

    @Transactional
    public void delete(Long id){
        long startedAt = System.nanoTime();

        Organization organization = tenantContext.getOrganization();
        ApiRoute route = getOwnedRoute(id, organization.getId());
        route.setConfigurationVersion(route.getConfigurationVersion()+1);
        route.setUpdatedAt(LocalDateTime.now());

        saveVersion(route, "DELETED");

        //audit
        auditService.record(organization, "DELETE_ROUTE", "API_ROUTE",
                route.getRouteId(), startedAt, "Route configuration version "
                        + route.getConfigurationVersion() + " created");

        // event pushing
        configurationEventService.publish("DELETE", organization.getId(),
                route.getRouteId(), route.getConfigurationVersion());

        apiRouteRepository.delete(route);



    }




    // Tenant Api Route helpers

    private ApiRoute getOwnedRoute(Long id, Long organizationId ){
        return apiRouteRepository.findByIdAndOrganizationId(id, organizationId)
                .orElseThrow(()-> new ApiException(HttpStatus.NOT_FOUND, "Route not found"));

    }

    private List<RouteResponse> toResponse(List<ApiRoute> routes){
        return routes.stream().map(route ->
                RouteResponse.from(route))
                .toList();
    }


    private void apply(ApiRoute apiRoute, RouteRequest request){
        apiRoute.setRouteId(request.getRouteId());
        apiRoute.setName(request.getName());
        apiRoute.setPathPattern(request.getPathPattern());
        apiRoute.setTargetBaseUrl(request.getTargetBaseUrl());
        apiRoute.setTargetPathPrefix(request.getTargetPathPrefix());
        apiRoute.setRequestsPerMinute(request.getRequestsPerMinute());
        apiRoute.setResponseTimeoutMs(request.getResponseTimeoutMs());
        apiRoute.setIdempotencyEnabled(request.isIdempotencyEnabled());
        apiRoute.setActive(request.isActive());
        apiRoute.setUpdatedAt(LocalDateTime.now());
        apiRoute.setAllowedMethods(normalizeMethod(request.getAllowedMethods()));

        apiRoute.getHeaderRules().clear();
        for (HeaderRuleRequest ruleRequest : request.getHeaderRules()){
            RouteHeaderRule rule = new RouteHeaderRule();
            rule.setRoute(apiRoute);
            rule.setDirection(ruleRequest.getDirection().toUpperCase(Locale.ENGLISH));
            rule.setAction(ruleRequest.getAction().toUpperCase(Locale.ENGLISH));
            rule.setHeaderName(ruleRequest.getHeaderName());
            rule.setHeaderValue(ruleRequest.getHeaderValue());
            rule.setCreatedAt(LocalDateTime.now());
            rule.setUpdatedAt(LocalDateTime.now());
            apiRoute.getHeaderRules().add(rule);

        }

    }

    public void validate(RouteRequest request, Organization organization){
        String tenantPrefix = "/"+organization.getSlug()+"/";

        // ex.: PathPattern -> /foodfast/orders/**
        if(!request.getPathPattern().startsWith(tenantPrefix)){
            throw new ApiException(HttpStatus.BAD_REQUEST,
                    "pathPattern must starts with the tenant prefix"+ tenantPrefix);
        }

        // ex. : TargetPathPrefix -> /localhost:8089/orders -> so should start with /orders or /payment
        if(!request.getTargetPathPrefix().startsWith("/")){
            throw  new ApiException(HttpStatus.BAD_REQUEST,
                    "targetPathPrefix must starts with /");
        }

        try {
            URI uri = URI.create(request.getTargetBaseUrl());
            if(!"http".equalsIgnoreCase(uri.getScheme())
              && !"https".equalsIgnoreCase(uri.getScheme())){
                throw  new IllegalArgumentException();
            }

        }catch(IllegalArgumentException exc){
            throw new ApiException(HttpStatus.BAD_REQUEST,
                    "targetBaseUrl must be a valid HTTP or HTTPS URL");
        }

        normalizeMethod(request.getAllowedMethods());

        for (HeaderRuleRequest rule : request.getHeaderRules()){
            String direction = rule.getDirection().toUpperCase(Locale.ENGLISH);
            String action = rule.getAction().toUpperCase(Locale.ENGLISH);

            // Direction -> request or response
            if (!"REQUEST".equals(direction)  &&
                !"RESPONSE".equals(direction)){
                throw new ApiException(HttpStatus.BAD_REQUEST,
                        "Header Direction must be REQUEST or RESPONSE");

            }
            // Action -> add or remove
            if(!"ADD".equals(action) && !"REMOVE".equals(action)){
                throw new ApiException(HttpStatus.BAD_REQUEST,
                        "Header Action must be ADD or REMOVE");
            }

            if("ADD".equals(action) &&
                    (rule.getHeaderValue() == null || rule.getHeaderValue().trim().isEmpty())){
                throw new ApiException(HttpStatus.BAD_REQUEST, "ADD header rule require headerValue");
            }



        }




    }

    public Set<String> normalizeMethod(Set<String> methods){
        Set<String> normalize = new HashSet<>();
        for (String method : methods){
            String value = method.toUpperCase(Locale.ENGLISH);
            try {
                HttpMethod.valueOf(value);

            }catch (IllegalArgumentException exc){
                throw new ApiException(HttpStatus.BAD_REQUEST,
                        "Unsupported HTTP method: "+ method);
            }
            normalize.add(value);

        }
        return normalize;


    }





//    public Set<String> norMethod(Set<String> methods){
//
//        Set<String> normalize = methods.stream()
//                .map(val -> {
//                    String value = val.toUpperCase(Locale.ENGLISH);
//                    try {
//                        HttpMethod.valueOf(value);
//                    }catch (IllegalArgumentException exc){
//                        throw new ApiException(HttpStatus.BAD_REQUEST,
//                                "Unsupported HTTP method: "+ val);
//                    }
//                    return value;
//                }).collect(Collectors.toSet());
//        return normalize;
//
//    }


    //Gateway Methods :

    @Transactional(readOnly = true)
    public List<RouteResponse> findAllActiveForGateway(){

        return toResponse(apiRouteRepository
                .findAllByActiveTrueAndOrganizationStatus(OrganizationStatus.ACTIVE));
    }

    // Version Methods :

    public void saveVersion(ApiRoute route, String changeType){

        RouteConfigurationVersion version = new RouteConfigurationVersion();
        version.setRouteId(route.getRouteId());
        version.setOrganization(route.getOrganization());
        version.setChangeType(changeType);
        version.setVersionNumber(route.getConfigurationVersion());
        version.setConfigurationSnapshot(
                objectMapper.writeValueAsString(RouteResponse.from(route)));
        version.setCreatedAt(LocalDateTime.now());
        versionRepository.save(version);

    }

    @Transactional(readOnly = true)
    public List<RouteVersionResponse> getVersions(String routeId){

        Organization organization = tenantContext.getOrganization();
        List<RouteConfigurationVersion> versions =
                versionRepository.findByOrganizationIdAndRouteIdOrderByVersionNumberDesc(organization.getId(), routeId);

        List<RouteVersionResponse> responses = new ArrayList<>();
        for (RouteConfigurationVersion version : versions){
            responses.add(RouteVersionResponse.from(version));
        }

        return responses;
    }


    // reading All Audit records of a Tenant organization

    public List<AuditRecordResponse> getAuditRecords(){

        Organization organization = tenantContext.getOrganization();
        List<AuditRecordResponse> response = new ArrayList<>();
        List<ControlPlaneAuditRecord> records = auditRecordRepository
                .findAllByOrganizationIdOrderByCreatedAtDesc(organization.getId());

        for (ControlPlaneAuditRecord record : records){
            response.add(AuditRecordResponse.from(record));
        }
        return response;

    }









    


}
