package com.immoagency.service.impl;

import com.immoagency.dto.auth.UserDto;
import com.immoagency.dto.resident.PreferencesDto;
import com.immoagency.dto.resident.ProfileUpdateRequest;
import com.immoagency.entity.User;
import com.immoagency.exception.ApiException;
import com.immoagency.mapper.UserMapper;
import com.immoagency.repository.UserRepository;
import com.immoagency.security.CurrentUser;
import com.immoagency.service.ProfileService;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class ProfileServiceImpl implements ProfileService {

    private final UserRepository users;
    private final UserMapper mapper;

    public ProfileServiceImpl(UserRepository users, UserMapper mapper) {
        this.users = users;
        this.mapper = mapper;
    }

    private User current() {
        return users.findById(CurrentUser.get().id()).orElseThrow(() -> ApiException.notFound("Compte"));
    }

    @Override
    @Transactional
    public UserDto update(ProfileUpdateRequest r) {
        User u = current();
        u.setFullName(r.fullName().trim());
        u.setPhone(r.phone() == null || r.phone().isBlank() ? null : r.phone().trim());
        return mapper.toDto(u);
    }

    @Override
    @Transactional(readOnly = true)
    public PreferencesDto preferences() {
        return mapper.toPreferences(current());
    }

    @Override
    @Transactional
    public PreferencesDto updatePreferences(PreferencesDto p) {
        User u = current();
        u.setPrefReportUpdates(p.reportUpdates());
        u.setPrefInfoRequests(p.infoRequests());
        u.setPrefAnnouncements(p.announcements());
        u.setPrefListings(p.listings());
        return mapper.toPreferences(u);
    }
}
