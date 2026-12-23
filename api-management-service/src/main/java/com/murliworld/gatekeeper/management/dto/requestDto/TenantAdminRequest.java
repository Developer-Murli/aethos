package com.murliworld.gatekeeper.management.dto.requestDto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

@Setter
@Getter
@NoArgsConstructor
public class TenantAdminRequest {


    @NotBlank
    @Size(max = 100)
    private String username;

    @NotBlank
    @Size(min = 8,max = 100)
    private String password;

    private boolean enabled = true;


}
