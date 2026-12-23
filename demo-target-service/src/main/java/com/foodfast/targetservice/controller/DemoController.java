package com.foodfast.targetservice.controller;

import org.springframework.web.bind.annotation.*;

import java.util.Map;
import java.util.UUID;
import java.util.concurrent.atomic.AtomicLong;

@RestController
public class DemoController {

    // Counts how many times a payment was REALLY executed (proof for the idempotency test)

    private final AtomicLong paymentExecutions = new AtomicLong();

    @GetMapping("/orders/{id}")
    public Map<String, Object> order(@PathVariable String id){
        return Map.of("orderId", id, "status", "CONFIRMED");
    }

    @PostMapping("/payments")
    public Map<String, Object> pay(@RequestBody Map<String, Object> body) throws InterruptedException {
        Thread.sleep(200);   // pretend to do real work, so duplicate requests overlap
        long execution = paymentExecutions.incrementAndGet();
        return Map.of("paymentId", UUID.randomUUID().toString(),
                "execution", execution, "received", body);
    }

    @GetMapping("/slow/{ms}")
    public Map<String, Object> slow(@PathVariable long ms) throws InterruptedException {
        Thread.sleep(ms);
        return Map.of("sleptMs", ms);
    }

    @GetMapping("/stats")
    public Map<String, Object> stats() {
        return Map.of("paymentExecutions", paymentExecutions.get());
    }

    @PostMapping("/stats/reset")
    public Map<String, Object> reset() {
        paymentExecutions.set(0);
        return Map.of("paymentExecutions", 0);
    }

}
