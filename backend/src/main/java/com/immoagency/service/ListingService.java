package com.immoagency.service;

import com.immoagency.dto.agency.LeadDto;
import com.immoagency.dto.resident.InterestRequestRequest;
import com.immoagency.dto.resident.ListingDto;
import com.immoagency.entity.enums.ListingKind;
import com.immoagency.entity.enums.ListingTransaction;
import java.util.List;
import java.util.UUID;

/** Biens à acquérir et demandes d’information (« leads »). */
public interface ListingService {
    List<ListingDto> published(ListingKind kind, ListingTransaction transaction);

    ListingDto get(UUID id);

    void submitInterest(InterestRequestRequest request);

    List<LeadDto> leads();

    LeadDto setHandled(UUID leadId, boolean handled);
}
