package com.immoagency.controller;

import com.immoagency.dto.auth.UserDto;
import com.immoagency.dto.resident.PreferencesDto;
import com.immoagency.dto.resident.ProfileUpdateRequest;
import com.immoagency.service.ProfileService;
import jakarta.validation.Valid;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/me")
public class ProfileController {

    private final ProfileService profiles;

    public ProfileController(ProfileService profiles) {
        this.profiles = profiles;
    }

    @PutMapping("/profile")
    public UserDto update(@Valid @RequestBody ProfileUpdateRequest request) {
        return profiles.update(request);
    }

    @GetMapping("/preferences")
    public PreferencesDto preferences() {
        return profiles.preferences();
    }

    @PutMapping("/preferences")
    public PreferencesDto updatePreferences(@Valid @RequestBody PreferencesDto preferences) {
        return profiles.updatePreferences(preferences);
    }
}
