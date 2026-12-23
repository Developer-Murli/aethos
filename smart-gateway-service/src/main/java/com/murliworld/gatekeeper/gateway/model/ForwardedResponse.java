package com.murliworld.gatekeeper.gateway.model;

import lombok.AllArgsConstructor;
import lombok.Getter;
import org.springframework.http.HttpHeaders;

@Getter
@AllArgsConstructor
public class ForwardedResponse {
    private int status;
    private HttpHeaders headers;
    private byte[] body;

}
