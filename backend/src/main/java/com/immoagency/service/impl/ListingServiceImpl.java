package com.immoagency.service.impl;

import com.immoagency.security.AgencyScope;
import com.immoagency.dto.agency.LeadDto;
import com.immoagency.dto.resident.InterestRequestRequest;
import com.immoagency.dto.resident.ListingDto;
import com.immoagency.entity.InterestRequest;
import com.immoagency.entity.Listing;
import com.immoagency.entity.enums.ListingKind;
import com.immoagency.entity.enums.ListingTransaction;
import com.immoagency.exception.ApiException;
import com.immoagency.mapper.CommunicationMapper;
import com.immoagency.repository.InterestRequestRepository;
import com.immoagency.repository.ListingRepository;
import com.immoagency.repository.UserRepository;
import com.immoagency.security.CurrentUser;
import com.immoagency.service.ListingService;
import java.time.Instant;
import java.util.List;
import java.util.UUID;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class ListingServiceImpl implements ListingService {

    private final ListingRepository listings;
    private final InterestRequestRepository leads;
    private final UserRepository users;
    private final CommunicationMapper mapper;
    private final AgencyScope scope;

    public ListingServiceImpl(ListingRepository listings, InterestRequestRepository leads, UserRepository users, CommunicationMapper mapper,
            AgencyScope scope) {
        this.scope = scope;
        this.listings = listings;
        this.leads = leads;
        this.users = users;
        this.mapper = mapper;
    }

    @Override
    @Transactional(readOnly = true)
    public List<ListingDto> published(ListingKind kind, ListingTransaction transaction) {
        return listings.findByPublishedTrueOrderByCreatedAtDesc().stream()
                .filter(l -> kind == null || l.getKind() == kind)
                .filter(l -> transaction == null || l.getTransaction() == transaction)
                .map(mapper::toDto).toList();
    }

    @Override
    @Transactional(readOnly = true)
    public ListingDto get(UUID id) {
        return listings.findById(id).filter(Listing::isPublished).map(mapper::toDto).orElseThrow(() -> ApiException.notFound("Bien"));
    }

    @Override
    @Transactional
    public void submitInterest(InterestRequestRequest r) {
        Listing listing = listings.findById(r.listingId()).filter(Listing::isPublished).orElseThrow(() -> ApiException.notFound("Bien"));
        InterestRequest i = new InterestRequest();
        i.setListing(listing);
        i.setUser(users.getReferenceById(CurrentUser.get().id()));
        i.setName(r.name().trim());
        i.setPhone(r.phone().trim());
        i.setEmail(r.email() == null || r.email().isBlank() ? null : r.email().trim());
        i.setMessage(r.message() == null || r.message().isBlank() ? null : r.message().trim());
        i.setPreferredContact(r.preferredContact());
        i.setHandled(false);
        i.setAt(Instant.now());
        leads.save(i);
    }

    @Override
    @Transactional(readOnly = true)
    public List<LeadDto> leads() {
        return leads.findAllWithListing().stream().filter(i -> scope.allows(i.getListing().getAgency())).limit(200).map(mapper::toDto).toList();
    }

    @Override
    @Transactional
    public LeadDto setHandled(UUID leadId, boolean handled) {
        InterestRequest i = leads.findById(leadId).orElseThrow(() -> ApiException.notFound("Demande"));
        scope.require(i.getListing().getAgency(), "Demande");
        i.setHandled(handled);
        return mapper.toDto(i);
    }
}
