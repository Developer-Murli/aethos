package com.murliworld.gatekeeper.gateway.model;

import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.util.HashMap;
import java.util.List;
import java.util.Map;

@Getter
@Setter
@NoArgsConstructor
public class IdempotencyRecord {

    private String state;   // PROCESSING or COMPLETED
    private String fingerprint;    // Hash of the Original Request including --> Request's method + path + query + body
    private int Status;     // saved response status
    private Map<String, List<String>> headers = new HashMap<>();   // saved Response Headers
    private String bodyBase64;      //body byte stored as text format

    public static IdempotencyRecord processing(String fingerprint){
        IdempotencyRecord record = new IdempotencyRecord();
        record.setState("PROCESSING");
        record.setFingerprint(fingerprint);
        return record;

    }


}
