package com.murliworld.gatekeeper.management.controller;

import com.murliworld.gatekeeper.management.dto.requestDto.RouteRequest;
import com.murliworld.gatekeeper.management.dto.requestDto.RouteStatusRequest;
import com.murliworld.gatekeeper.management.dto.responseDto.AuditRecordResponse;
import com.murliworld.gatekeeper.management.dto.responseDto.RouteResponse;
import com.murliworld.gatekeeper.management.dto.responseDto.RouteVersionResponse;
import com.murliworld.gatekeeper.management.service.RouteService;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/tenant")
public class TenantRouteController {

    private final RouteService routeService;

    public TenantRouteController(RouteService routeService){
        this.routeService=routeService;
    }

    // Route -->  CRUD


    //1. Create

    @PostMapping("/routes")
    public ResponseEntity<RouteResponse> create(@Valid @RequestBody RouteRequest request){
        return ResponseEntity.status(HttpStatus.CREATED).body(routeService.create(request));
    }



    //2. Get, GetAll
    @GetMapping("/routes")
    public ResponseEntity<List<RouteResponse>> findAll(){
        return ResponseEntity.ok(routeService.findAllForTenant());
    }

    @GetMapping("/routes/{id}")
    public ResponseEntity<RouteResponse> findById( @PathVariable Long id){
        return ResponseEntity.ok(routeService.findById(id));
    }

    //3. update

    @PutMapping("/routes/{id}")
    public ResponseEntity<RouteResponse> update(@PathVariable Long id, @Valid @RequestBody RouteRequest request){
    return ResponseEntity.ok(routeService.update(id, request));
    }


    //4. patch
    @PatchMapping("/routes/{id}/status")
    public ResponseEntity<RouteResponse> updateStatus(@PathVariable Long id,
                                                      @Valid @RequestBody RouteStatusRequest request){
    return ResponseEntity.ok(routeService.changeStatus(id, request));
    }

    //5. delete

    @DeleteMapping("/routes/{id}")
    public ResponseEntity<Void> delete(@PathVariable Long id){
        routeService.delete(id);
        return ResponseEntity.noContent().build();
    }


    // now fetching the all versions of any one Specific route by routeId --> /orders

    @GetMapping("/route-versions/{routeId}")
    public ResponseEntity<List<RouteVersionResponse>> getVersions(@PathVariable String routeId){
        return  ResponseEntity.ok(routeService.getVersions(routeId));
    }

    //read all Audit records of a Tenant's organization

    @GetMapping("/audit-records")
    public ResponseEntity<List<AuditRecordResponse>> getAuditRecords(){
        return ResponseEntity.ok(routeService.getAuditRecords());
    }

}
