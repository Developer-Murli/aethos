package com.murliworld.gatekeeper.management.dto.responseDto;

import lombok.*;

import java.time.LocalDateTime;

@AllArgsConstructor
@Setter
@Getter
public class HealthResponse {

    private String serviceStatus;
    private String dbStatus;
    private LocalDateTime timeStamp;

}
