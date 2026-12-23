package com.murliworld.gatekeeper.management.controller;

import com.murliworld.gatekeeper.management.dto.requestDto.OrganizationRequest;
import com.murliworld.gatekeeper.management.dto.requestDto.OrganizationStatusRequest;
import com.murliworld.gatekeeper.management.dto.requestDto.TenantAdminRequest;
import com.murliworld.gatekeeper.management.dto.responseDto.OrganizationResponse;
import com.murliworld.gatekeeper.management.dto.responseDto.TenantAdminResponse;
import com.murliworld.gatekeeper.management.entity.Organization;
import com.murliworld.gatekeeper.management.service.OrganizationService;
import jakarta.validation.Valid;
import org.apache.coyote.Response;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/platform/organizations")
public class PlatformOrganizationController {

    private final OrganizationService organizationService;

    public PlatformOrganizationController(OrganizationService organizationService){
        this.organizationService=organizationService;
    }

    // CRUD --> Organization

    //1. Create
    @PostMapping
    public ResponseEntity<OrganizationResponse> create(@Valid @RequestBody OrganizationRequest request){
        return ResponseEntity.status(HttpStatus.CREATED).body(organizationService.create(request));
    }

    //2. Read all

    @GetMapping
    public ResponseEntity<List<OrganizationResponse>> findAll(){
//        return ResponseEntity.status(HttpStatus.OK).body(organizationService.findAll());
    return ResponseEntity.ok(organizationService.findAll());
    }


    //3. Read one

    @GetMapping("/{id}")
    public ResponseEntity<OrganizationResponse> findById( @PathVariable Long id){
        return ResponseEntity.ok(organizationService.findById(id));
    }


    //4. Update

    @PutMapping("/{id}")
    public ResponseEntity<OrganizationResponse> update(@PathVariable Long id,
                                                       @Valid @RequestBody OrganizationRequest request){
        return ResponseEntity.ok(organizationService.update(id, request));

    }


    //5. Patch
    @PatchMapping("/{id}/status")
    public ResponseEntity<OrganizationResponse> changeStatus(@PathVariable Long id ,
                                                             @Valid @RequestBody OrganizationStatusRequest request ){
        return ResponseEntity.ok(organizationService.changeStatus(id, request));
    }


    //6. Delete (Soft Delete)
    @DeleteMapping("/{id}")
    public ResponseEntity<Void> delete( @PathVariable Long id){
        organizationService.delete(id);
        return ResponseEntity.noContent().build();

    }

    // CRUD --> Tenant Admins

    @PostMapping("/{organizationId}/tenant-admin")
    public ResponseEntity<TenantAdminResponse> createTenantAdmin(@PathVariable Long organizationId,
                                                                 @Valid @RequestBody TenantAdminRequest request ){
        return ResponseEntity.status(HttpStatus.CREATED).body(organizationService.createTenantAdmin(organizationId, request));
    }

    @GetMapping("/{organizationId}/tenant-admin")
    public ResponseEntity<TenantAdminResponse> getTenantAdmin(@PathVariable Long organizationId){
        return ResponseEntity.ok(organizationService.getTenantAdmin(organizationId));
    }

    @PutMapping("/{organizationId}/tenant-admin")
    public ResponseEntity<TenantAdminResponse> updateTenantAdmin(@PathVariable Long organizationId,
                                                                 @RequestBody TenantAdminRequest request){
        return ResponseEntity.ok(organizationService.updateTenantAdmin(organizationId, request));
    }

    @DeleteMapping("/{organizationId}/tenant-admin")
    public ResponseEntity<Void> deleteTenantAdmin(@PathVariable Long organizationId){
        organizationService.deleteTenantAdmin(organizationId);
        return ResponseEntity.noContent().build();
    }












}
