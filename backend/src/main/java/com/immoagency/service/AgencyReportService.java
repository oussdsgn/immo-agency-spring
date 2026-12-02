package com.immoagency.service;

import com.immoagency.dto.agency.*;
import com.immoagency.dto.resident.MessageRequest;
import java.util.List;
import java.util.UUID;

/** Traitement des signalements par l’agence : circuit de statuts, demandes d’informations, interventions. */
public interface AgencyReportService {
    List<AgencyReportSummaryDto> list();

    AgencyReportDetailDto get(UUID reportId);

    AgencyReportDetailDto changeStatus(UUID reportId, StatusChangeRequest request);

    AgencyReportDetailDto requestInfo(UUID reportId, InfoRequestRequest request);

    AgencyReportDetailDto dispatch(UUID reportId, DispatchRequest request);

    AgencyReportDetailDto sendMessage(UUID reportId, MessageRequest request);
}
