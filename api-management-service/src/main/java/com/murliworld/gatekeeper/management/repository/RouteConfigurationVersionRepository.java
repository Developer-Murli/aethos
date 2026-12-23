package com.murliworld.gatekeeper.management.repository;

import com.murliworld.gatekeeper.management.entity.RouteConfigurationVersion;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface RouteConfigurationVersionRepository extends JpaRepository<RouteConfigurationVersion, Long> {

List<RouteConfigurationVersion> findByOrganizationIdAndRouteIdOrderByVersionNumberDesc(
        Long organizationId, String routeId
);

}
