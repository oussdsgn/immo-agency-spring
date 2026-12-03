package com.immoagency.service.impl;

import com.immoagency.dto.agency.*;
import com.immoagency.entity.*;
import com.immoagency.exception.ApiException;
import com.immoagency.mapper.RealEstateMapper;
import com.immoagency.repository.*;
import com.immoagency.security.AccessCodeGenerator;
import com.immoagency.security.AgencyScope;
import com.immoagency.service.PhotoService;
import com.immoagency.service.ResidenceService;
import java.time.Instant;
import java.util.HashSet;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import java.util.stream.Collectors;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@Transactional
public class ResidenceServiceImpl implements ResidenceService {

    private final ResidenceRepository residences;
    private final BuildingRepository buildings;
    private final UnitRepository units;
    private final MembershipRepository memberships;
    private final ReportRepository reports;
    private final AccessCodeGenerator codes;
    private final RealEstateMapper mapper;
    private final AgencyRepository agencies;
    private final AgencyScope scope;
    private final PhotoService photoService;
    private final ResidencePhotoRepository residencePhotos;

    public ResidenceServiceImpl(ResidenceRepository residences, BuildingRepository buildings, UnitRepository units,
            MembershipRepository memberships, ReportRepository reports, AccessCodeGenerator codes, RealEstateMapper mapper,
            AgencyRepository agencies, AgencyScope scope, PhotoService photoService, ResidencePhotoRepository residencePhotos) {
        this.photoService = photoService;
        this.residencePhotos = residencePhotos;
        this.agencies = agencies;
        this.scope = scope;
        this.residences = residences;
        this.buildings = buildings;
        this.units = units;
        this.memberships = memberships;
        this.reports = reports;
        this.codes = codes;
        this.mapper = mapper;
    }

    @Override
    @Transactional(readOnly = true)
    public List<ResidenceSummaryDto> list() {
        Map<UUID, Long> buildingCount = buildings.findAll().stream()
                .collect(Collectors.groupingBy(b -> b.getResidence().getId(), Collectors.counting()));
        Map<UUID, Long> unitCount = units.findAll().stream()
                .collect(Collectors.groupingBy(u -> u.getBuilding().getResidence().getId(), Collectors.counting()));
        Map<UUID, Long> open = reports.findAllForAgency().stream().filter(r -> r.getStatus().isOpen())
                .collect(Collectors.groupingBy(r -> r.getUnit().getBuilding().getResidence().getId(), Collectors.counting()));
        Map<UUID, Long> residents = memberships.countResidentsPerResidence().stream()
                .collect(Collectors.toMap(row -> (UUID) row[0], row -> (Long) row[1]));
        return residences.findAllByOrderByNameAsc().stream()
                .filter(r -> scope.allows(r.getAgency()))
                .map(r -> new ResidenceSummaryDto(r.getId(), r.getName(), r.getAddress(), r.getCity(), r.getPalette(), r.getStyle(), r.getFloors(), r.getPhoto(),
                        r.getAgency().getId(), r.getAgency().getName(),
                        buildingCount.getOrDefault(r.getId(), 0L).intValue(), unitCount.getOrDefault(r.getId(), 0L).intValue(),
                        open.getOrDefault(r.getId(), 0L), residents.getOrDefault(r.getId(), 0L)))
                .toList();
    }

    @Override
    @Transactional(readOnly = true)
    public ResidenceDetailDto get(UUID id) {
        Residence r = residences.findById(id).orElseThrow(() -> ApiException.notFound("Résidence"));
        scope.require(r, "Résidence");
        Map<UUID, List<Membership>> members = memberships.findByResidence(id).stream()
                .collect(Collectors.groupingBy(m -> m.getUnit().getId()));
        return mapper.toDetail(r, buildings.findByResidenceIdOrderByNameAsc(id), units.findByResidence(id), members);
    }

    @Override
    public ResidenceDetailDto create(ResidenceRequest req) {
        Residence r = new Residence();
        r.setCreatedAt(Instant.now());
        apply(r, req);
        residences.save(r);
        applyPhoto(r, req);
        return get(r.getId());
    }

    @Override
    public ResidenceDetailDto update(UUID id, ResidenceRequest req) {
        Residence r = residences.findById(id).orElseThrow(() -> ApiException.notFound("Résidence"));
        apply(r, req);
        applyPhoto(r, req);
        return get(id);
    }

    private void apply(Residence r, ResidenceRequest q) {
        if (q.agencyId() != null) {
            r.setAgency(agencies.findById(q.agencyId()).orElseThrow(() -> ApiException.notFound("Agence")));
        } else if (r.getAgency() == null) {
            // Sans précision, la seule agence existante ; avec plusieurs agences, il faut choisir.
            List<Agency> all = agencies.findAll();
            if (all.size() != 1) {
                throw ApiException.badRequest("agency_required", "Choisissez l’agence qui gère cette résidence");
            }
            r.setAgency(all.getFirst());
        }
        r.setName(q.name().trim());
        r.setAddress(trim(q.address(), ""));
        r.setCity(trim(q.city(), ""));
        r.setManagerName(trim(q.managerName(), null));
        r.setPhone(trim(q.phone(), null));
        r.setEmail(trim(q.email(), null));
        r.setEmergencyPhone(trim(q.emergencyPhone(), null));
        r.setGuardPhone(trim(q.guardPhone(), null));
        r.setAmenities(q.amenities() == null ? new HashSet<>() : new HashSet<>(q.amenities()));
        r.setPalette(q.palette() == null ? "sand" : q.palette());
        r.setStyle(q.style() == null ? "block" : q.style());
        r.setFloors(q.floors() == null ? 5 : q.floors());
    }

    /**
     * Photo de la résidence : une photo importée (photoData) est vérifiée et enregistrée, et
     * residences.photo prend la valeur « custom-<horodatage> » qui versionne son adresse.
     * La valeur « custom-… » renvoyée telle quelle par le formulaire garde la photo importée ;
     * une photo proposée la remplace et supprime l’image importée.
     */
    private void applyPhoto(Residence r, ResidenceRequest q) {
        if (q.photoData() != null && !q.photoData().isBlank()) {
            PhotoService.ValidatedPhoto p = photoService.validate(q.photoData());
            ResidencePhoto stored = residencePhotos.findById(r.getId()).orElseGet(ResidencePhoto::new);
            Instant now = Instant.now();
            stored.setResidenceId(r.getId());
            stored.setContentType(p.contentType());
            stored.setData(p.bytes());
            stored.setUpdatedAt(now);
            residencePhotos.save(stored);
            r.setPhoto("custom-" + now.getEpochSecond());
            return;
        }
        String photo = q.photo() == null || q.photo().isBlank() ? null : q.photo();
        boolean keepsUpload = photo != null && photo.equals(r.getPhoto()) && photo.startsWith("custom-");
        if (keepsUpload) {
            return;
        }
        if (photo != null && photo.startsWith("custom-")) {
            photo = null; // valeur « custom-… » inconnue : retour à la photo du style
        }
        if (r.getPhoto() != null && r.getPhoto().startsWith("custom-")) {
            residencePhotos.deleteById(r.getId());
        }
        r.setPhoto(photo);
    }

    @Override
    @Transactional(readOnly = true)
    public java.util.Optional<ResidencePhoto> photo(UUID id) {
        return residencePhotos.findById(id);
    }

    private static String trim(String s, String fallback) {
        return s == null || s.isBlank() ? fallback : s.trim();
    }

    @Override
    public void delete(UUID id) {
        Residence r = residences.findById(id).orElseThrow(() -> ApiException.notFound("Résidence"));
        if (reports.existsForResidence(id)) {
            throw ApiException.conflict("in_use", "Des signalements sont liés à cette résidence : suppression impossible");
        }
        units.deleteAll(units.findByResidence(id));
        units.flush();
        residences.delete(r);
    }

    @Override
    public ResidenceDetailDto addBuilding(UUID residenceId, BuildingRequest req) {
        Residence r = residences.findById(residenceId).orElseThrow(() -> ApiException.notFound("Résidence"));
        if (buildings.existsByResidenceIdAndNameIgnoreCase(residenceId, req.name().trim())) {
            throw ApiException.conflict("duplicate", "Ce bâtiment existe déjà");
        }
        Building b = new Building();
        b.setResidence(r);
        b.setName(req.name().trim());
        buildings.save(b);
        return get(residenceId);
    }

    @Override
    public void deleteBuilding(UUID buildingId) {
        Building b = buildings.findById(buildingId).orElseThrow(() -> ApiException.notFound("Bâtiment"));
        if (!units.findByBuildingId(buildingId).isEmpty()) {
            throw ApiException.conflict("in_use", "Supprimez d’abord les logements de ce bâtiment");
        }
        buildings.delete(b);
    }

    @Override
    public UnitDto addUnit(UUID buildingId, UnitRequest req) {
        Building b = buildings.findById(buildingId).orElseThrow(() -> ApiException.notFound("Bâtiment"));
        if (units.findByBuildingId(buildingId).stream().anyMatch(u -> u.getNumber().equalsIgnoreCase(req.number().trim()))) {
            throw ApiException.conflict("duplicate", "Ce numéro de logement existe déjà dans le bâtiment");
        }
        Unit u = new Unit();
        u.setBuilding(b);
        u.setNumber(req.number().trim());
        u.setFloor(req.floor());
        u.setAreaSqm(req.areaSqm());
        u.setRooms(req.rooms());
        u.setAccessCode(freeCode());
        u.setCreatedAt(Instant.now());
        units.save(u);
        return new UnitDto(u.getId(), u.getFloor(), u.getNumber(), u.getAreaSqm(), u.getRooms(), u.getAccessCode(), List.of());
    }

    private String freeCode() {
        for (int i = 0; i < 5; i++) {
            String code = codes.next();
            if (!units.existsByAccessCode(code)) {
                return code;
            }
        }
        throw new IllegalStateException("Aucun code libre trouvé");
    }

    @Override
    public void deleteUnit(UUID unitId) {
        Unit u = units.findById(unitId).orElseThrow(() -> ApiException.notFound("Logement"));
        if (reports.existsByUnitId(unitId)) {
            throw ApiException.conflict("in_use", "Des signalements sont liés à ce logement : suppression impossible");
        }
        units.delete(u);
    }

    /** Nouveau code : l’ancien cesse de fonctionner, les comptes déjà rattachés restent liés. */
    @Override
    public String regenerateCode(UUID unitId) {
        Unit u = units.findById(unitId).orElseThrow(() -> ApiException.notFound("Logement"));
        u.setAccessCode(freeCode());
        return u.getAccessCode();
    }

    @Override
    public void removeMember(UUID unitId, UUID userId) {
        memberships.delete(memberships.findByUserIdAndUnitId(userId, unitId).orElseThrow(() -> ApiException.notFound("Occupant")));
    }

}
