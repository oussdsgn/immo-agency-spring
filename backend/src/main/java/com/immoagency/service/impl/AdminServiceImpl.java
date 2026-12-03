package com.immoagency.service.impl;

import com.immoagency.dto.admin.AccountDto;
import com.immoagency.dto.admin.AdminStatsDto;
import com.immoagency.entity.User;
import com.immoagency.entity.enums.ReportStatus;
import com.immoagency.entity.enums.Role;
import com.immoagency.exception.ApiException;
import com.immoagency.mapper.UserMapper;
import com.immoagency.repository.*;
import com.immoagency.security.CurrentUser;
import com.immoagency.service.AdminService;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.*;

@Service
public class AdminServiceImpl implements AdminService {

    private static final List<Role> STAFF_ROLES = List.of(Role.PENDING_STAFF, Role.AGENT, Role.ADMIN);

    private final UserRepository users;
    private final MembershipRepository memberships;
    private final ReportRepository reports;
    private final ResidenceRepository residences;
    private final BuildingRepository buildings;
    private final UnitRepository units;
    private final TechnicianRepository technicians;
    private final ListingRepository listings;
    private final InterestRequestRepository leads;
    private final UserMapper mapper;
    private final AgencyRepository agencies;

    public AdminServiceImpl(UserRepository users, MembershipRepository memberships, ReportRepository reports, ResidenceRepository residences,
                            BuildingRepository buildings, UnitRepository units, TechnicianRepository technicians, ListingRepository listings,
                            InterestRequestRepository leads, UserMapper mapper, AgencyRepository agencies) {
        this.agencies = agencies;
        this.users = users;
        this.memberships = memberships;
        this.reports = reports;
        this.residences = residences;
        this.buildings = buildings;
        this.units = units;
        this.technicians = technicians;
        this.listings = listings;
        this.leads = leads;
        this.mapper = mapper;
    }

    @Override
    @Transactional(readOnly = true)
    public AdminStatsDto stats() {
        Map<Role, Long> accounts = new EnumMap<>(Role.class);
        for (Role r : Role.values()) accounts.put(r, 0L);
        users.countPerRole().forEach(row -> accounts.put((Role) row[0], (Long) row[1]));
        Map<ReportStatus, Long> byStatus = new EnumMap<>(ReportStatus.class);
        for (ReportStatus s : ReportStatus.values()) byStatus.put(s, 0L);
        reports.countPerStatus().forEach(row -> byStatus.put((ReportStatus) row[0], (Long) row[1]));
        return new AdminStatsDto(accounts, agencies.count(), residences.count(), buildings.count(), units.count(), memberships.countOccupiedUnits(),
                byStatus, technicians.countByActiveTrue(), listings.countByPublishedTrue(), leads.countByHandledFalse());
    }

    @Override
    @Transactional(readOnly = true)
    public List<AccountDto> accounts() {
        Map<UUID, Long> unitCounts = toMap(memberships.countUnitsPerUser());
        Map<UUID, Long> reportCounts = toMap(reports.countPerResident());
        // Un résident dépend de l’agence de la (ou des) résidence(s) où il a un logement.
        Map<UUID, TreeSet<String>> residentAgencies = new HashMap<>();
        memberships.agencyNamePerUser().forEach(row -> residentAgencies.computeIfAbsent((UUID) row[0], k -> new TreeSet<>()).add((String) row[1]));
        return users.findAllByOrderByCreatedAtDesc().stream()
                .map(u -> mapper.toAccountDto(u, unitCounts.getOrDefault(u.getId(), 0L), reportCounts.getOrDefault(u.getId(), 0L),
                        u.getAgency() != null ? u.getAgency().getName()
                                : residentAgencies.containsKey(u.getId()) ? String.join(", ", residentAgencies.get(u.getId())) : null))
                .toList();
    }

    @Override
    @Transactional
    public AccountDto changeRole(UUID userId, Role role, UUID agencyId) {
        if (userId.equals(CurrentUser.get().id())) {
            throw ApiException.badRequest("not_allowed", "Vous ne pouvez pas modifier votre propre rôle");
        }
        if (!STAFF_ROLES.contains(role)) {
            throw ApiException.badRequest("validation", "Rôle invalide");
        }
        User u = users.findById(userId).filter(x -> STAFF_ROLES.contains(x.getRole()))
                .orElseThrow(() -> ApiException.notFound("Membre de l’équipe"));
        if (agencyId != null) {
            u.setAgency(agencies.findById(agencyId).orElseThrow(() -> ApiException.notFound("Agence")));
        }
        if (role == Role.AGENT && u.getAgency() == null) {
            throw ApiException.badRequest("agency_required", "Choisissez l’agence de cet agent");
        }
        u.setRole(role);
        return mapper.toAccountDto(u, 0, 0, u.getAgency() == null ? null : u.getAgency().getName());
    }

    @Override
    @Transactional
    public AccountDto assignAgency(UUID userId, UUID agencyId) {
        User u = users.findById(userId).filter(x -> x.getRole() == Role.AGENT || x.getRole() == Role.PENDING_STAFF)
                .orElseThrow(() -> ApiException.notFound("Compte agence"));
        if (agencyId == null && u.getRole() == Role.AGENT) {
            throw ApiException.badRequest("agency_required", "Un agent doit être rattaché à une agence");
        }
        u.setAgency(agencyId == null ? null : agencies.findById(agencyId).orElseThrow(() -> ApiException.notFound("Agence")));
        return mapper.toAccountDto(u, 0, 0, u.getAgency() == null ? null : u.getAgency().getName());
    }

    @Override
    @Transactional
    public void deleteAccount(UUID userId) {
        if (userId.equals(CurrentUser.get().id())) {
            throw ApiException.badRequest("not_allowed", "Vous ne pouvez pas supprimer votre propre compte");
        }
        User u = users.findById(userId).orElseThrow(() -> ApiException.notFound("Compte"));
        reports.deleteByResident(u.getId()); // historique, messages et photos suivent (on delete cascade)
        users.delete(u);                      // logements rattachés, notifications et jetons suivent
    }

    private static Map<UUID, Long> toMap(List<Object[]> rows) {
        Map<UUID, Long> m = new HashMap<>();
        rows.forEach(r -> m.put((UUID) r[0], (Long) r[1]));
        return m;
    }
}
