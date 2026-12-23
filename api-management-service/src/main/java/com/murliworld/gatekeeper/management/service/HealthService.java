package com.murliworld.gatekeeper.management.service;

import lombok.RequiredArgsConstructor;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Service;

@Service
@RequiredArgsConstructor
public class HealthService {

    private final JdbcTemplate jdbcTemplate;

//    public HealthService(JdbcTemplate jdbcTemplate){
//        this.jdbcTemplate=jdbcTemplate;
//    }

//    //Here Second param says that - we are taking output of this query in Integer format
//    Integer result = jdbcTemplate.queryForObject("SELECT 1", Integer.class);
//    //Integer i = 1;
//        if(Integer.valueOf(1).equals(result)){
//        databaseStatus="UP";
//    }

    public String getHealth(){

        String databaseStatus="DOWN";
        try {
            Integer result = jdbcTemplate.queryForObject("SELECT 1", Integer.class);
            if(Integer.valueOf(1).equals(result)){
                databaseStatus="UP";
            }
        }catch (Exception exc){
            System.out.println("MySQL Health check Failed!");
        }

        return databaseStatus;

    }

}
