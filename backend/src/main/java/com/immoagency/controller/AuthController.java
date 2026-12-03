package com.immoagency.controller;

import com.immoagency.dto.auth.*;
import com.immoagency.service.AuthService;
import jakarta.validation.Valid;
import java.util.Map;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;

/** Comptes et sessions. */
@RestController
@RequestMapping("/api/auth")
public class AuthController {

    private final AuthService auth;

    public AuthController(AuthService auth) {
        this.auth = auth;
    }

    @PostMapping("/register")
    @ResponseStatus(HttpStatus.CREATED)
    public AuthResponse register(@Valid @RequestBody RegisterResidentRequest request) {
        return auth.registerResident(request);
    }

    @PostMapping("/register-staff")
    @ResponseStatus(HttpStatus.CREATED)
    public AuthResponse registerStaff(@Valid @RequestBody RegisterStaffRequest request) {
        return auth.registerStaff(request);
    }

    @GetMapping("/agencies")
    public java.util.List<com.immoagency.dto.auth.AgencyOptionDto> agencies() {
        return auth.agencyOptions();
    }

    @PostMapping("/login")
    public AuthResponse login(@Valid @RequestBody LoginRequest request) {
        return auth.login(request);
    }

    @GetMapping("/me")
    public UserDto me() {
        return auth.me();
    }

    @PostMapping("/bootstrap-admin")
    public Map<String, Boolean> bootstrapAdmin() {
        return Map.of("promoted", auth.bootstrapAdmin());
    }

    @PostMapping("/password-reset/request")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void requestReset(@Valid @RequestBody PasswordResetRequest request) {
        auth.requestPasswordReset(request);
    }

    @PostMapping("/password-reset/confirm")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void confirmReset(@Valid @RequestBody PasswordResetConfirm request) {
        auth.confirmPasswordReset(request);
    }
}
