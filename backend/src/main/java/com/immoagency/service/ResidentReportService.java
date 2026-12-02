package com.immoagency.service;

import com.immoagency.dto.resident.*;
import java.util.List;
import java.util.UUID;

/** Signalements côté résident : dépôt, suivi, échanges, avis. */
public interface ResidentReportService {
    List<ReportSummaryDto> myReports(UUID unitId);

    ReportDetailDto get(UUID reportId);

    ReportDetailDto create(CreateReportRequest request);

    ReportDetailDto addMessage(UUID reportId, MessageRequest request);

    ReportDetailDto submitFeedback(UUID reportId, FeedbackRequest request);
}
