package com.immoagency.controller;

import com.immoagency.dto.resident.InterestRequestRequest;
import com.immoagency.dto.resident.ListingDto;
import com.immoagency.entity.enums.ListingKind;
import com.immoagency.entity.enums.ListingTransaction;
import com.immoagency.service.ListingService;
import jakarta.validation.Valid;
import java.util.List;
import java.util.UUID;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;

/** Biens à acquérir (consultation publique, demande d’information authentifiée). */
@RestController
@RequestMapping("/api/listings")
public class ListingController {

    private final ListingService listings;

    public ListingController(ListingService listings) {
        this.listings = listings;
    }

    @GetMapping
    public List<ListingDto> list(@RequestParam(required = false) ListingKind kind, @RequestParam(required = false) ListingTransaction transaction) {
        return listings.published(kind, transaction);
    }

    @GetMapping("/{id}")
    public ListingDto get(@PathVariable UUID id) {
        return listings.get(id);
    }

    @PostMapping("/interest")
    @ResponseStatus(HttpStatus.CREATED)
    public void interest(@Valid @RequestBody InterestRequestRequest request) {
        listings.submitInterest(request);
    }
}
