package com.immoagency.service.impl;

import com.immoagency.dto.resident.ClaimUnitRequest;
import com.immoagency.dto.resident.PropertyDto;
import com.immoagency.entity.Membership;
import com.immoagency.entity.Unit;
import com.immoagency.entity.User;
import com.immoagency.exception.ApiException;
import com.immoagency.mapper.PropertyMapper;
import com.immoagency.repository.MembershipRepository;
import com.immoagency.repository.UnitRepository;
import com.immoagency.repository.UserRepository;
import com.immoagency.security.AuthenticatedUser;
import com.immoagency.security.CurrentUser;
import com.immoagency.service.PropertyService;
import java.time.Instant;
import java.util.List;
import java.util.Locale;
import java.util.UUID;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class PropertyServiceImpl implements PropertyService {

    private final MembershipRepository memberships;
    private final UnitRepository units;
    private final UserRepository users;
    private final PropertyMapper mapper;

    public PropertyServiceImpl(MembershipRepository memberships, UnitRepository units, UserRepository users, PropertyMapper mapper) {
        this.memberships = memberships;
        this.units = units;
        this.users = users;
        this.mapper = mapper;
    }

    @Override
    @Transactional(readOnly = true)
    public List<PropertyDto> myProperties() {
        return memberships.findForUser(CurrentUser.get().id()).stream().map(mapper::toDto).toList();
    }

    @Override
    @Transactional(readOnly = true)
    public PropertyDto myProperty(UUID unitId) {
        return memberships.findForUser(CurrentUser.get().id()).stream()
                .filter(m -> m.getUnit().getId().equals(unitId))
                .findFirst()
                .map(mapper::toDto)
                .orElseThrow(() -> ApiException.notFound("Logement"));
    }

    @Override
    @Transactional
    public PropertyDto claim(ClaimUnitRequest r) {
        AuthenticatedUser me = CurrentUser.get();
        Unit unit = units.findByAccessCode(r.code().trim().toUpperCase(Locale.ROOT))
                .orElseThrow(() -> ApiException.badRequest("invalid_code", "Code logement invalide"));
        if (memberships.existsByUserIdAndUnitId(me.id(), unit.getId())) {
            return myProperty(unit.getId());
        }
        User user = users.getReferenceById(me.id());
        Membership m = new Membership();
        m.setUser(user);
        m.setUnit(unit);
        m.setOccupancy(r.occupancy());
        m.setCreatedAt(Instant.now());
        memberships.save(m);
        return myProperty(unit.getId());
    }
}
