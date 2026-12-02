package com.immoagency.service;

import com.immoagency.dto.auth.UserDto;
import com.immoagency.dto.resident.PreferencesDto;
import com.immoagency.dto.resident.ProfileUpdateRequest;

public interface ProfileService {
    UserDto update(ProfileUpdateRequest request);

    PreferencesDto preferences();

    PreferencesDto updatePreferences(PreferencesDto preferences);
}
