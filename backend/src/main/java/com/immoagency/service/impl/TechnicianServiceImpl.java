package com.immoagency.service.impl;

import com.immoagency.dto.agency.TechnicianDto;
import com.immoagency.dto.agency.TechnicianRequest;
import com.immoagency.entity.Technician;
import com.immoagency.exception.ApiException;
import com.immoagency.mapper.RealEstateMapper;
import com.immoagency.repository.TechnicianRepository;
import com.immoagency.service.TechnicianService;
import java.time.Instant;
import java.util.List;
import java.util.Locale;
import java.util.UUID;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@Transactional
public class TechnicianServiceImpl implements TechnicianService {

    private final TechnicianRepository technicians;
    private final RealEstateMapper mapper;

    public TechnicianServiceImpl(TechnicianRepository technicians, RealEstateMapper mapper) {
        this.technicians = technicians;
        this.mapper = mapper;
    }

    @Override
    @Transactional(readOnly = true)
    public List<TechnicianDto> list(boolean includeInactive) {
        return (includeInactive ? technicians.findAllByOrderByNameAsc() : technicians.findByActiveTrueOrderByNameAsc())
                .stream().map(mapper::toDto).toList();
    }

    @Override
    public TechnicianDto create(TechnicianRequest r) {
        Technician t = new Technician();
        t.setName(r.name().trim());
        t.setTrade(r.trade().name().toLowerCase(Locale.ROOT));
        t.setPhone(r.phone() == null || r.phone().isBlank() ? null : r.phone().trim());
        t.setCompany(r.company() == null || r.company().isBlank() ? null : r.company().trim());
        t.setActive(true);
        t.setCreatedAt(Instant.now());
        return mapper.toDto(technicians.save(t));
    }

    @Override
    public TechnicianDto setActive(UUID id, boolean active) {
        Technician t = technicians.findById(id).orElseThrow(() -> ApiException.notFound("Technicien"));
        t.setActive(active);
        return mapper.toDto(t);
    }
}
