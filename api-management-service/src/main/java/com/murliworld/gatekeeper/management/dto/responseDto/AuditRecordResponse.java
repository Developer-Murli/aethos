package com.murliworld.gatekeeper.management.dto.responseDto;

import com.murliworld.gatekeeper.management.entity.ControlPlaneAuditRecord;
import lombok.AllArgsConstructor;
import lombok.Getter;

import java.time.LocalDateTime;

@Getter
@AllArgsConstructor
public class AuditRecordResponse {

    private Long id;
    private String actor;
    private String action;
    private String resourceType;
    private String resourceId;
    private String correlationId;
    private Long durationMs;
    private String result;
    private String details;
    private LocalDateTime createdAt;

    public static AuditRecordResponse from(ControlPlaneAuditRecord auditRecord){
        return new AuditRecordResponse(auditRecord.getId(),auditRecord.getActor(),
                auditRecord.getAction(), auditRecord.getResourceType(), auditRecord.getResourceId(),
                auditRecord.getCorrelationId(), auditRecord.getDurationMs(),
                auditRecord.getResult(), auditRecord.getDetails(),
                auditRecord.getCreatedAt());
    }


}
