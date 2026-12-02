package com.immoagency.service.impl;

import com.immoagency.dto.agency.StaffDto;
import com.immoagency.entity.User;
import com.immoagency.entity.enums.Role;
import com.immoagency.exception.ApiException;
import com.immoagency.mapper.UserMapper;
import com.immoagency.repository.UserRepository;
import com.immoagency.security.CurrentUser;
import com.immoagency.service.StaffService;
import java.util.List;
import java.util.UUID;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class StaffServiceImpl implements StaffService {

    private static final List<Role> STAFF_ROLES = List.of(Role.PENDING_STAFF, Role.AGENT, Role.ADMIN);

    private final UserRepository users;
    private final UserMapper mapper;

    public StaffServiceImpl(UserRepository users, UserMapper mapper) {
        this.users = users;
        this.mapper = mapper;
    }

    @Override
    @Transactional(readOnly = true)
    public List<StaffDto> team() {
        return users.findByRoleInOrderByCreatedAtAsc(STAFF_ROLES).stream().map(mapper::toStaffDto).toList();
    }

    /** Réservé aux administrateurs (vérifié par le contrôleur) ; un résident ne peut pas devenir agent. */
    @Override
    @Transactional
    public StaffDto changeRole(UUID userId, Role role) {
        if (userId.equals(CurrentUser.get().id())) {
            throw ApiException.badRequest("not_allowed", "Vous ne pouvez pas modifier votre propre rôle");
        }
        if (!STAFF_ROLES.contains(role)) {
            throw ApiException.badRequest("validation", "Rôle invalide");
        }
        User u = users.findById(userId).filter(x -> STAFF_ROLES.contains(x.getRole()))
                .orElseThrow(() -> ApiException.notFound("Membre de l’équipe"));
        u.setRole(role);
        return mapper.toStaffDto(u);
    }
}
