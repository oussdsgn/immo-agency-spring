package com.immoagency.controller;

import com.immoagency.entity.ResidencePhoto;
import com.immoagency.exception.ApiException;
import com.immoagency.service.ResidenceService;
import java.time.Duration;
import java.util.UUID;
import org.springframework.http.CacheControl;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RestController;

/**
 * Photo importée d’une résidence, servie comme une image (balise img, sans jeton).
 * L’adresse est versionnée par le client (?v=…), d’où un cache long.
 */
@RestController
public class ResidencePhotoController {

    private final ResidenceService residences;

    public ResidencePhotoController(ResidenceService residences) {
        this.residences = residences;
    }

    @GetMapping("/api/residence-photos/{id}")
    public ResponseEntity<byte[]> photo(@PathVariable UUID id) {
        ResidencePhoto p = residences.photo(id).orElseThrow(() -> ApiException.notFound("Photo"));
        return ResponseEntity.ok()
                .contentType(MediaType.parseMediaType(p.getContentType()))
                .cacheControl(CacheControl.maxAge(Duration.ofDays(365)).cachePublic())
                .header("X-Content-Type-Options", "nosniff")
                .body(p.getData());
    }
}
