package com.immoagency.mapper;

import com.immoagency.dto.agency.AgencyReportDetailDto;
import com.immoagency.dto.agency.AgencyReportSummaryDto;
import com.immoagency.dto.resident.EventDto;
import com.immoagency.dto.resident.FeedbackDto;
import com.immoagency.dto.resident.MessageDto;
import com.immoagency.dto.resident.PhotoDto;
import com.immoagency.dto.resident.ReportDetailDto;
import com.immoagency.dto.resident.ReportSummaryDto;
import com.immoagency.entity.Report;
import com.immoagency.entity.ReportEvent;
import com.immoagency.entity.ReportMessage;
import com.immoagency.entity.ReportPhoto;
import com.immoagency.entity.Technician;
import java.util.Base64;
import java.util.List;
import org.mapstruct.Mapper;
import org.mapstruct.Mapping;

/** Entité Report ⇄ DTO : le résident et l’agence ne voient que les champs qui les concernent. */
@Mapper
public interface ReportMapper {

    @Mapping(target = "reference", expression = "java(ReportReference.of(report.getNumber(), report.getCreatedAt()))")
    @Mapping(target = "unitId", source = "unit.id")
    @Mapping(target = "residenceName", source = "unit.building.residence.name")
    @Mapping(target = "buildingName", source = "unit.building.name")
    @Mapping(target = "unitNumber", source = "unit.number")
    ReportSummaryDto toSummary(Report report);

    @Mapping(target = "reference", expression = "java(ReportReference.of(report.getNumber(), report.getCreatedAt()))")
    @Mapping(target = "unitId", source = "unit.id")
    @Mapping(target = "residenceName", source = "unit.building.residence.name")
    @Mapping(target = "buildingName", source = "unit.building.name")
    @Mapping(target = "unitNumber", source = "unit.number")
    @Mapping(target = "unitFloor", source = "unit.floor")
    @Mapping(target = "technicianName", source = "assignee")
    @Mapping(target = "feedback", source = "report")
    ReportDetailDto toDetail(Report report);

    @Mapping(target = "reference", expression = "java(ReportReference.of(report.getNumber(), report.getCreatedAt()))")
    @Mapping(target = "assigneeId", source = "assignee.id")
    @Mapping(target = "assigneeName", source = "assignee")
    @Mapping(target = "unitId", source = "unit.id")
    @Mapping(target = "unitNumber", source = "unit.number")
    @Mapping(target = "unitFloor", source = "unit.floor")
    @Mapping(target = "buildingName", source = "unit.building.name")
    @Mapping(target = "residenceId", source = "unit.building.residence.id")
    @Mapping(target = "residenceName", source = "unit.building.residence.name")
    @Mapping(target = "residentName", source = "resident.fullName")
    @Mapping(target = "residentPhone", source = "resident.phone")
    @Mapping(target = "residentEmail", source = "resident.email")
    @Mapping(target = "residentActivity", source = "residentActivityKind")
    @Mapping(target = "agencyId", source = "unit.building.residence.agency.id")
    @Mapping(target = "agencyName", source = "unit.building.residence.agency.name")
    AgencyReportSummaryDto toAgencySummary(Report report);

    default AgencyReportDetailDto toAgencyDetail(Report report) {
        return new AgencyReportDetailDto(
                toAgencySummary(report),
                report.getDescription(),
                report.getLocation(),
                report.getFeedbackComment(),
                report.getStatus().agencyTransitions(),
                toEvents(report.getEvents()),
                toMessages(report.getMessages()),
                toPhotos(report.getPhotos()));
    }

    EventDto toEvent(ReportEvent event);

    List<EventDto> toEvents(List<ReportEvent> events);

    @Mapping(target = "author", source = "authorKind")
    MessageDto toMessage(ReportMessage message);

    List<MessageDto> toMessages(List<ReportMessage> messages);

    default PhotoDto toPhoto(ReportPhoto p) {
        String dataUrl = "data:" + p.getContentType() + ";base64," + Base64.getEncoder().encodeToString(p.getData());
        return new PhotoDto(p.getId(), p.getMessage() == null ? null : p.getMessage().getId(), p.getName(), p.getSizeBytes(), p.getAddedKind(), p.getAt(), dataUrl);
    }

    List<PhotoDto> toPhotos(List<ReportPhoto> photos);

    default FeedbackDto toFeedback(Report report) {
        return report.getFeedbackAt() == null ? null : new FeedbackDto(report.getFeedbackRating(), report.getFeedbackComment(), report.getFeedbackAt());
    }

    /** « Karim Belkacem (Plomberie Express) » */
    default String technicianLabel(Technician t) {
        if (t == null) {
            return null;
        }
        return t.getCompany() == null || t.getCompany().isBlank() ? t.getName() : t.getName() + " (" + t.getCompany() + ")";
    }
}
