package com.murliworld.gatekeeper.gateway.service;

import com.murliworld.gatekeeper.gateway.dto.HeaderRule;
import org.springframework.http.HttpHeaders;
import org.springframework.stereotype.Service;

import java.util.List;
import java.util.Set;
import java.util.regex.Pattern;

@Service
public class HeaderRuleService {

    //These Header Rules should be ignored bcs changing them can break httpclient while exchange
    // bcs these headers are forbidden from user so user can not add it explicitly
    // httpclient/ browser will add it by itself automatically
    // if --> adding them
    // in Browser : will overwrite them with his self created headers of these name and value
    // in postman : will give permission to send them but server will check if the *host* are not matched so it give 400 bad request error response
    // in RestClient : will throw the IllegalArgumentException while adding it

    private static final Set<String> PROTECTED_HEADERS = Set.of(
            "host", "content-length", "expect", "x-correlation-id", "connection","keep-alive",
            "proxy-authenticate", "proxy-authorization", "te", "trailer", "transfer-encoding",
            "upgrade");

    private static final Pattern VALID_NAME = Pattern.compile("^[!#$%&'*+.^_`|~0-9A-Za-z-]+$");

    public void applyRequestRules(HttpHeaders headers, List<HeaderRule> rules){
        apply(headers, rules, "REQUEST");
    }

    public void applyResponseRules(HttpHeaders headers, List<HeaderRule> rules ){
        apply(headers, rules, "RESPONSE");

    }

    private void apply(HttpHeaders headers, List<HeaderRule> rules, String direction){

        if(rules == null || rules.isEmpty()){
            return;
        }

        // Phase 1 : REMOVE Rule
        for (HeaderRule rule : rules){
            if (matches(rule, direction, "REMOVE") && isUsableName(rule.getHeaderName())){
                headers.remove((rule.getHeaderName()));
            }
        }

        // Phase 2: ADD Rule
        for (HeaderRule rule : rules){
            if(matches(rule, direction, "ADD") && isUsableName(rule.getHeaderName()) &&
                    isUsableValue(rule.getHeaderValue())){
                headers.set(rule.getHeaderName(), rule.getHeaderValue());

            }

        }

    }

    private boolean matches(HeaderRule rule, String direction, String action){
        return direction.equalsIgnoreCase(rule.getDirection())
                && action.equalsIgnoreCase(rule.getAction());
    }

    private boolean isUsableName(String name ){
        return name != null && VALID_NAME.matcher(name).matches()
                && !PROTECTED_HEADERS.contains(name.toLowerCase());
    }
    private boolean isUsableValue(String value){

        return value != null
                && !value.isBlank()
                && value.indexOf('\r') < 0
                && value.indexOf('\n') < 0;

    }







}
