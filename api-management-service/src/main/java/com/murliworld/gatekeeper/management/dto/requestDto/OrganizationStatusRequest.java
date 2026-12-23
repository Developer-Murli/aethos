package com.murliworld.gatekeeper.management.dto.requestDto;

import com.murliworld.gatekeeper.management.entity.OrganizationStatus;
import jakarta.validation.constraints.NotNull;
import lombok.Getter;
import lombok.Setter;

@Setter
@Getter
public class OrganizationStatusRequest {

    @NotNull
    private OrganizationStatus status;

}
