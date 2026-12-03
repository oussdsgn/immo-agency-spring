package com.immoagency.service.impl;

import com.immoagency.dto.admin.AgencyDto;
import com.immoagency.dto.admin.AgencyRequest;
import com.immoagency.entity.Agency;
import com.immoagency.entity.enums.ReportStatus;
import com.immoagency.exception.ApiException;
import com.immoagency.repository.*;
import com.immoagency.service.AgencyService;
import java.time.Instant;
import java.util.*;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@Transactional
public class AgencyServiceImpl implements AgencyService {

    private static final List<ReportStatus> OPEN = Arrays.stream(ReportStatus.values()).filter(ReportStatus::isOpen).toList();

    private final AgencyRepository agencies;
    private final ResidenceRepository residences;
    private final UnitRepository units;
    private final MembershipRepository memberships;
    private final UserRepository users;
    private final ReportRepository reports;

    public AgencyServiceImpl(AgencyRepository agencies, ResidenceRepository residences, UnitRepository units, MembershipRepository memberships,
            UserRepository users, ReportRepository reports) {
        this.agencies = agencies;
        this.residences = residences;
        this.units = units;
        this.memberships = memberships;
        this.users = users;
        this.reports = reports;
    }

    @Override
    @Transactional(readOnly = true)
    public List<AgencyDto> list() {
        Map<UUID, Long> res = toMap(residences.countPerAgency());
        Map<UUID, Long> uni = toMap(units.countPerAgency());
        Map<UUID, Long> people = toMap(memberships.countResidentsPerAgency());
        Map<UUID, Long> agents = toMap(users.countAgentsPerAgency());
        Map<UUID, Long> open = toMap(reports.countPerAgency(OPEN));
        return agencies.findAllByOrderByNameAsc().stream().map(a -> new AgencyDto(a.getId(), a.getName(), a.getCity(), a.getPhone(), a.getEmail(),
                a.getCreatedAt(), a.isActive(), a.getSuspendedAt(), a.getSuspensionReason(), res.getOrDefault(a.getId(), 0L), uni.getOrDefault(a.getId(), 0L), people.getOrDefault(a.getId(), 0L),
                agents.getOrDefault(a.getId(), 0L), open.getOrDefault(a.getId(), 0L))).toList();
    }

    @Override
    public AgencyDto create(AgencyRequest r) {
        Agency a = new Agency();
        a.setCreatedAt(Instant.now());
        apply(a, r);
        agencies.save(a);
        return one(a.getId());
    }

    @Override
    public AgencyDto update(UUID id, AgencyRequest r) {
        Agency a = agencies.findById(id).orElseThrow(() -> ApiException.notFound("Agence"));
        apply(a, r);
        return one(id);
    }

    @Override
    public AgencyDto setStatus(UUID id, com.immoagency.dto.admin.AgencyStatusRequest r) {
        Agency a = agencies.findById(id).orElseThrow(() -> ApiException.notFound("Agence"));
        if (r.active()) {
            a.setActive(true);
            a.setSuspendedAt(null);
            a.setSuspensionReason(null);
        } else {
            String reason = blank(r.reason());
            if (reason == null) {
                throw ApiException.badRequest("reason_required", "Indiquez le motif de la suspension");
            }
            if (a.isActive()) {
                a.setSuspendedAt(Instant.now());
            }
            a.setActive(false);
            a.setSuspensionReason(reason);
        }
        return one(id);
    }

    @Override
    public void delete(UUID id) {
        Agency a = agencies.findById(id).orElseThrow(() -> ApiException.notFound("Agence"));
        if (residences.existsByAgencyId(id)) {
            throw ApiException.conflict("in_use", "Cette agence gère encore des résidences : confiez-les d’abord à une autre agence");
        }
        agencies.delete(a);
    }

    private void apply(Agency a, AgencyRequest r) {
        String name = r.name().trim();
        agencies.findByNameIgnoreCase(name).filter(other -> !other.getId().equals(a.getId())).ifPresent(other -> {
            throw ApiException.conflict("duplicate", "Une agence porte déjà ce nom");
        });
        a.setName(name);
        a.setCity(blank(r.city()) == null ? "" : r.city().trim());
        a.setPhone(blank(r.phone()));
        a.setEmail(blank(r.email()));
    }

    private AgencyDto one(UUID id) {
        agencies.flush();
        return list().stream().filter(d -> d.id().equals(id)).findFirst().orElseThrow();
    }

    private static String blank(String s) {
        return s == null || s.isBlank() ? null : s.trim();
    }

    private static Map<UUID, Long> toMap(List<Object[]> rows) {
        Map<UUID, Long> m = new HashMap<>();
        rows.forEach(r -> m.put((UUID) r[0], (Long) r[1]));
        return m;
    }
}
