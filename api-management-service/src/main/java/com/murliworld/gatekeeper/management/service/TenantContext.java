package com.murliworld.gatekeeper.management.service;

import com.murliworld.gatekeeper.management.entity.Organization;
import com.murliworld.gatekeeper.management.entity.OrganizationStatus;
import com.murliworld.gatekeeper.management.exception.ApiException;
import com.murliworld.gatekeeper.management.repository.OrganizationRepository;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.oauth2.server.resource.authentication.JwtAuthenticationToken;
import org.springframework.stereotype.Component;

@Component
public class TenantContext {

    private final OrganizationRepository organizationRepository;

    public TenantContext(OrganizationRepository organizationRepository){
        this.organizationRepository=organizationRepository;
    }

    public Organization getOrganization(){
        Authentication authentication = SecurityContextHolder.getContext().getAuthentication();

        if(!(authentication instanceof JwtAuthenticationToken)){
            throw new ApiException(HttpStatus.FORBIDDEN, "Tenant identity is missing");
        }

        Long organizationId = ((JwtAuthenticationToken) authentication).getToken()
                .getClaim("organizationId");

        if(organizationId == null){
            throw new ApiException(HttpStatus.FORBIDDEN, "Tenant identity is missing");
        }

//        Organization organization = organizationRepository.findById(organizationId)
//                .filter(org -> org.getStatus() == OrganizationStatus.ACTIVE).orElseThrow(()->
//                        new ApiException(HttpStatus.FORBIDDEN, "Organization is not active"));

        Organization organization = organizationRepository.findById(organizationId)
                .orElseThrow(()-> new ApiException(HttpStatus.NOT_FOUND, "Organization is not exists"));

        if(organization.getStatus() != OrganizationStatus.ACTIVE){
            throw new ApiException(HttpStatus.FORBIDDEN, "Organization is not active");
        }

return organization;

    }

}
