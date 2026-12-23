package com.murliworld.gatekeeper.management.dto.responseDto;

import com.murliworld.gatekeeper.management.entity.RouteConfigurationVersion;
import lombok.AllArgsConstructor;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.time.LocalDateTime;

@Getter
@Setter
@AllArgsConstructor
@NoArgsConstructor
public class RouteVersionResponse {

    private Long id;
    private String routeId;
    private Long versionNumber;
    private String changeType;
    private String configurationSnapshot;
    private LocalDateTime createdAt;

    public static RouteVersionResponse from(RouteConfigurationVersion version){
        RouteVersionResponse response = new RouteVersionResponse();
        response.setId(version.getId());
        response.setRouteId(version.getRouteId());
        response.setChangeType(version.getChangeType());
        response.setVersionNumber(version.getVersionNumber());
        response.setConfigurationSnapshot(version.getConfigurationSnapshot());
        response.setCreatedAt(version.getCreatedAt());

        return response;

    }


}
