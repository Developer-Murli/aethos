package com.murliworld.gatekeeper.management.service;

import com.murliworld.gatekeeper.management.entity.ControlPlaneAuditRecord;
import com.murliworld.gatekeeper.management.entity.Organization;
import com.murliworld.gatekeeper.management.repository.ControlPlaneAuditRecordRepository;
import jakarta.servlet.http.HttpServletRequest;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Service;
import org.springframework.web.context.request.RequestContextHolder;
import org.springframework.web.context.request.ServletRequestAttributes;

import java.time.LocalDateTime;

@Service
public class AuditService {


    private final ControlPlaneAuditRecordRepository auditRecordRepository;
    public AuditService(ControlPlaneAuditRecordRepository auditRecordRepository){
        this.auditRecordRepository=auditRecordRepository;
    }


    // RECORD by any Service Action to save in DB :

    public void record(Organization organization, String action,
                       String resourceType, String resourceId,
                       long startedAt, String details ){

        Authentication authentication = SecurityContextHolder.getContext().getAuthentication();

        // if auth == null so any system api calling is scheduled so that System will call it automatically
        // so in this case authentication == null and USER will be --> SYSTEM

        String actor = authentication == null ? "SYSTEM" : authentication.getName();

        ControlPlaneAuditRecord record = new ControlPlaneAuditRecord();
        record.setOrganization(organization);
        record.setActor(actor);
        record.setAction(action);
        record.setResourceType(resourceType);
        record.setResourceId(resourceId);
        record.setCorrelationId(getCorrelationId());
        record.setDurationMs(System.nanoTime() - startedAt / 1000000);
        record.setResult("SUCCESS");
        record.setDetails(details);
        record.setCreatedAt(LocalDateTime.now());
        auditRecordRepository.save(record);

    }

    public String getCorrelationId(){

        if(!(RequestContextHolder.getRequestAttributes() instanceof ServletRequestAttributes)){
            return null;
        }

        HttpServletRequest request = ((ServletRequestAttributes) RequestContextHolder.getRequestAttributes()).getRequest();
        return request.getHeader("X-Correlation-ID");

    }





}
