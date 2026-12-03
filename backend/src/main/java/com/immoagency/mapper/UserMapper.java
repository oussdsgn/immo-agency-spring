package com.immoagency.mapper;

import com.immoagency.dto.admin.AccountDto;
import com.immoagency.dto.auth.UserDto;
import com.immoagency.dto.resident.PreferencesDto;
import com.immoagency.entity.User;
import org.mapstruct.Mapper;
import org.mapstruct.Mapping;

@Mapper
public interface UserMapper {

    @Mapping(target = "agencyId", source = "agency.id")
    @Mapping(target = "agencyName", source = "agency.name")
    @Mapping(target = "agencyActive", expression = "java(user.getAgency() == null || user.getAgency().isActive())")
    UserDto toDto(User user);

    /** agencyName : agence d’un compte agence, ou agence(s) des résidences d’un résident. */
    @Mapping(target = "agencyId", source = "user.agency.id")
    @Mapping(target = "invited", expression = "java(user.getPasswordHash() == null)")
    AccountDto toAccountDto(User user, long units, long reports, String agencyName);

    @Mapping(target = "reportUpdates", source = "prefReportUpdates")
    @Mapping(target = "infoRequests", source = "prefInfoRequests")
    @Mapping(target = "announcements", source = "prefAnnouncements")
    @Mapping(target = "listings", source = "prefListings")
    PreferencesDto toPreferences(User user);
}
