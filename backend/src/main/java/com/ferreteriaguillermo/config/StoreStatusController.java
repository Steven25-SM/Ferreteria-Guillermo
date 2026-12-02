package com.ferreteriaguillermo.config;

import org.springframework.core.env.Environment;
import org.springframework.core.env.Profiles;
import org.springframework.web.bind.annotation.*;
import java.util.Map;

@RestController
public class StoreStatusController {
    private final Environment environment;
    public StoreStatusController(Environment environment) { this.environment = environment; }
    @GetMapping("/api/store-status")
    public Map<String, Object> status() {
        return Map.of("status", "ok", "demo", environment.acceptsProfiles(Profiles.of("local-demo")));
    }
}
