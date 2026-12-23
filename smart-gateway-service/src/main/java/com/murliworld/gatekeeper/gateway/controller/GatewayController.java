package com.murliworld.gatekeeper.gateway.controller;

import com.murliworld.gatekeeper.gateway.service.GatewayService;
import jakarta.servlet.http.HttpServletRequest;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
public class GatewayController {

    private final GatewayService gatewayService;
    public GatewayController(GatewayService gatewayService){
        this.gatewayService=gatewayService;
    }


    @RequestMapping("/**")
    public ResponseEntity<byte[]> proxy(HttpServletRequest request){

        return gatewayService.handle(request);
    }

    // because response travels in byte[] array format so
    // here we don't know which type of response should be given by the Target server
    // that the gateway will response to his client
    // so return that byte of array

    // and we don't know what kind of things should come in param like
    // QueryParam or PathVariable or request body or what kind of request body object might be comes
    // so we used HttpServletRequest which contains all meta data about any type of request

}
