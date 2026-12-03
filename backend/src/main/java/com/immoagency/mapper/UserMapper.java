package com.immoagency.mapper;

import com.immoagency.dto.admin.AccountDto;
import com.immoagency.dto.auth.UserDto;
import com.immoagency.dto.resident.PreferencesDto;
import com.immoagency.entity.User;
import org.mapstruct.Mapper;
import org.mapstruct.Mapping;

@Mapper
public interface UserMapper {

    UserDto toDto(User user);

    AccountDto toAccountDto(User user, long units, long reports);

    @Mapping(target = "reportUpdates", source = "prefReportUpdates")
    @Mapping(target = "infoRequests", source = "prefInfoRequests")
    @Mapping(target = "announcements", source = "prefAnnouncements")
    @Mapping(target = "listings", source = "prefListings")
    PreferencesDto toPreferences(User user);
}
