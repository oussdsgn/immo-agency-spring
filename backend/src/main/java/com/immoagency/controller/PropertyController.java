package com.immoagency.controller;

import com.immoagency.dto.resident.ClaimUnitRequest;
import com.immoagency.dto.resident.PropertyDto;
import com.immoagency.service.PropertyService;
import jakarta.validation.Valid;
import java.util.List;
import java.util.UUID;
import org.springframework.web.bind.annotation.*;

/** Logements du résident connecté. */
@RestController
@RequestMapping("/api/me/properties")
public class PropertyController {

    private final PropertyService properties;

    public PropertyController(PropertyService properties) {
        this.properties = properties;
    }

    @GetMapping
    public List<PropertyDto> list() {
        return properties.myProperties();
    }

    @GetMapping("/{id}")
    public PropertyDto get(@PathVariable UUID id) {
        return properties.myProperty(id);
    }

    @PostMapping("/claim")
    public PropertyDto claim(@Valid @RequestBody ClaimUnitRequest request) {
        return properties.claim(request);
    }
}
