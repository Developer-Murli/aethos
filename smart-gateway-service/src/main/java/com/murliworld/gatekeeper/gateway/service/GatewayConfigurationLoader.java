package com.murliworld.gatekeeper.gateway.service;

import com.murliworld.gatekeeper.gateway.client.ManagementApiClient;
import com.murliworld.gatekeeper.gateway.dto.GatewayRoute;
import com.murliworld.gatekeeper.gateway.event.ConfigurationEventConsumer;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.stereotype.Component;

import java.util.Collection;
import java.util.List;

@Component
public class GatewayConfigurationLoader implements ApplicationRunner {


    private final ManagementApiClient managementApiClient;
    private final RouteRegistry routeRegistry;


    public GatewayConfigurationLoader(ManagementApiClient managementApiClient, RouteRegistry routeRegistry){
        this.managementApiClient=managementApiClient;
        this.routeRegistry=routeRegistry;
    }


    @Override
    public void run(ApplicationArguments arguments){

    refresh();

    }

    public void refresh(){
        List<GatewayRoute> routes = managementApiClient.fetchActiveRoutes();
        routeRegistry.replaceAll(routes);






    }



}
