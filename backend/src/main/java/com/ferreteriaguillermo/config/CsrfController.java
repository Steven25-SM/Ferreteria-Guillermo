package com.ferreteriaguillermo.config;

import org.springframework.security.web.csrf.CsrfToken;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.Map;

@RestController
public class CsrfController {
    @GetMapping("/api/csrf")
    public Map<String, String> csrf(CsrfToken token) {
        // Al leer el token, CookieCsrfTokenRepository emite/renueva la cookie XSRF-TOKEN.
        return Map.of("token", token.getToken());
    }
}
