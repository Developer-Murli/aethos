package com.murliworld.gatekeeper.analytics.service;

import org.springframework.http.HttpStatus;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.stereotype.Component;
import org.springframework.web.server.ResponseStatusException;

@Component
public class TenantScopeResolver {

    // Returns the organization whose data may be read. null means "all organizations".
    public Long resolve(Jwt jwt, Long requestedOrganizationId) {
        String role = jwt.getClaimAsString("role");

        if ("TENANT_ADMIN".equals(role)) {
            Object claim = jwt.getClaim("organizationId");
            if (!(claim instanceof Number number)) {
                throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Tenant identity is missing");
            }
            // The URL parameter is IGNORED on purpose: only the signed token is trusted
            return number.longValue();
        }

        // PLATFORM_ADMIN: optional filter, null = every organization
        return requestedOrganizationId;
    }

}
