package com.immoagency.mapper;

import com.immoagency.dto.agency.LeadDto;
import com.immoagency.dto.resident.AnnouncementDto;
import com.immoagency.dto.resident.ListingDto;
import com.immoagency.dto.resident.NotificationDto;
import com.immoagency.entity.Announcement;
import com.immoagency.entity.InterestRequest;
import com.immoagency.entity.Listing;
import com.immoagency.entity.Notification;
import org.mapstruct.Mapper;
import org.mapstruct.Mapping;

@Mapper
public interface CommunicationMapper {

    @Mapping(target = "reportId", source = "report.id")
    @Mapping(target = "unitId", source = "unit.id")
    @Mapping(target = "announcementId", source = "announcement.id")
    NotificationDto toDto(Notification notification);

    @Mapping(target = "residenceId", source = "residence.id")
    @Mapping(target = "residenceName", source = "residence.name")
    @Mapping(target = "agencyId", source = "agency.id")
    @Mapping(target = "agencyName", source = "agency.name")
    AnnouncementDto toDto(Announcement announcement);

    @Mapping(target = "agencyName", source = "agency.name")
    ListingDto toDto(Listing listing);

    @Mapping(target = "listingId", source = "listing.id")
    @Mapping(target = "listingTitle", source = "listing.titleFr")
    @Mapping(target = "listingCity", source = "listing.city")
    @Mapping(target = "agencyName", source = "listing.agency.name")
    LeadDto toDto(InterestRequest request);
}
