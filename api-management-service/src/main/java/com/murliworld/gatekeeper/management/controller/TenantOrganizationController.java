package com.murliworld.gatekeeper.management.controller;

import com.murliworld.gatekeeper.management.dto.requestDto.TenantOrganizationRequest;
import com.murliworld.gatekeeper.management.dto.responseDto.OrganizationResponse;
import com.murliworld.gatekeeper.management.service.OrganizationService;
import jakarta.validation.Valid;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/tenant/organization")
public class TenantOrganizationController {

    private final OrganizationService organizationService;

    public TenantOrganizationController(OrganizationService organizationService){
        this.organizationService=organizationService;
    }

    //GET

    @GetMapping
    public ResponseEntity<OrganizationResponse> getOwnOrganization(){
        return ResponseEntity.ok(organizationService.getOwnOrganization());
    }


    // Update --> Name only of the organization
    @PutMapping
    public ResponseEntity<OrganizationResponse> updateOwnOrganization(
            @Valid @RequestBody TenantOrganizationRequest request){
      return ResponseEntity.ok(organizationService.updateOwnOrganization(request));
    }

}
