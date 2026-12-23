package com.murliworld.gatekeeper.gateway.config;

import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.config.http.SessionCreationPolicy;
import org.springframework.security.web.SecurityFilterChain;

@Configuration
public class SecurityConfig {

@Bean
public SecurityFilterChain securityFilterChain(HttpSecurity http) throws Exception{

    //what - http is an object provided by spring dependency IOC Container
    //why - it is fluid API for writing the web based security rule for specific Http Request

    // authorizeHttpRequest - it opens authorization rule configuration panel for URL Request
    http.csrf(csrf-> csrf.disable())
            .sessionManagement(s-> s.sessionCreationPolicy(SessionCreationPolicy.STATELESS))
            .authorizeHttpRequests(auth->
                    auth.anyRequest().permitAll());
    return http.build();
}

}
