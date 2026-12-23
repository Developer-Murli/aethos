package com.murliworld.gatekeeper.management.dto.responseDto;

import com.murliworld.gatekeeper.management.entity.RouteHeaderRule;
import lombok.AllArgsConstructor;
import lombok.Getter;
import lombok.Setter;

@Setter
@Getter
@AllArgsConstructor
public class HeaderRuleResponse {

    private Long id;
    private String direction;
    private String action;
    private String headerName;
    private String headerValue;

    public static HeaderRuleResponse from(RouteHeaderRule rule){
        return new HeaderRuleResponse(rule.getId(),
                rule.getDirection(), rule.getAction(),rule.getHeaderName(), rule.getHeaderValue());
    }

}
