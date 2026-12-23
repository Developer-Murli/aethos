package com.murliworld.gatekeeper.management.exception;

import org.springframework.http.HttpStatus;

public class ApiException extends RuntimeException {

    private final HttpStatus status;

    public ApiException( HttpStatus httpStatus , String message){
        super(message);
        this.status=httpStatus;
    }
    public HttpStatus getStatus(){
        return status;
    }

}
