package com.murliworld.gatekeeper.management.dto.responseDto;

import lombok.AllArgsConstructor;
import lombok.Getter;
import org.springframework.http.HttpStatus;

import java.time.LocalDateTime;
import java.util.Map;

@Getter
@AllArgsConstructor
public class ErrorResponse {

    // status, message, errors, localDateTime

    private HttpStatus status;
    private String message;
    private Map<String, String> errors;
    private LocalDateTime timestamp;


}
