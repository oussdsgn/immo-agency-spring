package com.immoagency.controller;

import com.immoagency.entity.AgencyImage;
import com.immoagency.exception.ApiException;
import com.immoagency.service.AgencyService;
import java.time.Duration;
import java.util.UUID;
import org.springframework.http.CacheControl;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RestController;

/** Logo ou photo de couverture d’une agence, servi comme une image (adresse versionnée par le client). */
@RestController
public class AgencyImageController {

    private final AgencyService agencies;

    public AgencyImageController(AgencyService agencies) {
        this.agencies = agencies;
    }

    @GetMapping("/api/agency-images/{id}/{kind}")
    public ResponseEntity<byte[]> image(@PathVariable UUID id, @PathVariable String kind) {
        if (!AgencyImage.LOGO.equals(kind) && !AgencyImage.COVER.equals(kind)) {
            throw ApiException.notFound("Image");
        }
        AgencyImage img = agencies.image(id, kind).orElseThrow(() -> ApiException.notFound("Image"));
        return ResponseEntity.ok()
                .contentType(MediaType.parseMediaType(img.getContentType()))
                .cacheControl(CacheControl.maxAge(Duration.ofDays(365)).cachePublic())
                .header("X-Content-Type-Options", "nosniff")
                .body(img.getData());
    }
}
