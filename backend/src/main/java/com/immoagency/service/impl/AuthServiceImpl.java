package com.immoagency.service.impl;

import com.immoagency.dto.auth.*;
import com.immoagency.entity.Membership;
import com.immoagency.entity.PasswordResetToken;
import com.immoagency.entity.Unit;
import com.immoagency.entity.User;
import com.immoagency.entity.enums.Occupancy;
import com.immoagency.entity.enums.Role;
import com.immoagency.exception.ApiException;
import com.immoagency.mapper.UserMapper;
import com.immoagency.repository.MembershipRepository;
import com.immoagency.repository.PasswordResetTokenRepository;
import com.immoagency.repository.UnitRepository;
import com.immoagency.repository.AgencyRepository;
import com.immoagency.repository.UserRepository;
import com.immoagency.security.*;
import com.immoagency.service.AuthService;
import com.immoagency.service.MailService;
import java.time.Duration;
import java.time.Instant;
import java.util.Locale;
import java.util.UUID;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Isolation;
import org.springframework.transaction.annotation.Transactional;

@Service
public class AuthServiceImpl implements AuthService {

    private static final Duration RESET_TTL = Duration.ofHours(1);

    private final UserRepository users;
    private final UnitRepository units;
    private final MembershipRepository memberships;
    private final PasswordResetTokenRepository resetTokens;
    private final PasswordEncoder passwords;
    private final JwtService jwt;
    private final LoginAttemptGuard attempts;
    private final TokenHasher tokens;
    private final MailService mail;
    private final UserMapper mapper;
    private final String frontendUrl;
    /** Haché factice : une connexion avec un e-mail inconnu prend autant de temps qu’avec un vrai compte. */
    private final String dummyHash;
    private final AgencyRepository agencies;

    @Override
    @Transactional(readOnly = true)
    public java.util.List<com.immoagency.dto.auth.AgencyOptionDto> agencyOptions() {
        return agencies.findAllByOrderByNameAsc().stream().filter(com.immoagency.entity.Agency::isActive)
                .map(a -> new com.immoagency.dto.auth.AgencyOptionDto(a.getId(), a.getName(), a.getCity())).toList();
    }

    public AuthServiceImpl(UserRepository users, UnitRepository units, MembershipRepository memberships, PasswordResetTokenRepository resetTokens,
            PasswordEncoder passwords, JwtService jwt, LoginAttemptGuard attempts, TokenHasher tokens, MailService mail, UserMapper mapper,
            AgencyRepository agencies, @Value("${app.frontend-url}") String frontendUrl) {
        this.agencies = agencies;
        this.users = users;
        this.units = units;
        this.memberships = memberships;
        this.resetTokens = resetTokens;
        this.passwords = passwords;
        this.jwt = jwt;
        this.attempts = attempts;
        this.tokens = tokens;
        this.mail = mail;
        this.mapper = mapper;
        this.frontendUrl = frontendUrl;
        this.dummyHash = passwords.encode(tokens.newToken());
    }

    private static String normalize(String email) {
        return email.trim().toLowerCase(Locale.ROOT);
    }

    private User newUser(String fullName, String email, String password, String phone, Role role) {
        if (users.existsByEmailIgnoreCase(email)) {
            throw ApiException.conflict("email_taken", "Un compte existe déjà avec cette adresse");
        }
        User u = new User();
        u.setEmail(email);
        u.setPasswordHash(passwords.encode(password));
        u.setFullName(fullName.trim());
        u.setPhone(phone == null || phone.isBlank() ? null : phone.trim());
        u.setRole(role);
        u.setPrefReportUpdates(true);
        u.setPrefInfoRequests(true);
        u.setPrefAnnouncements(true);
        u.setPrefListings(false);
        u.setCreatedAt(Instant.now());
        return users.save(u);
    }

    @Override
    @Transactional
    public AuthResponse registerResident(RegisterResidentRequest r) {
        // Le code est vérifié avant la création du compte : une faute de frappe ne laisse pas de compte orphelin.
        Unit unit = null;
        if (r.unitCode() != null && !r.unitCode().isBlank()) {
            unit = units.findByAccessCode(r.unitCode().trim().toUpperCase(Locale.ROOT))
                    .orElseThrow(() -> ApiException.badRequest("invalid_code", "Code logement invalide"));
        }
        String email = normalize(r.email());
        User invited = activateInvitation(email, unit, r);
        if (invited != null) {
            return new AuthResponse(jwt.issue(invited.getId()), mapper.toDto(invited));
        }
        User user = newUser(r.fullName(), email, r.password(), r.phone(), Role.RESIDENT);
        if (unit != null) {
            Membership m = new Membership();
            m.setUser(user);
            m.setUnit(unit);
            m.setOccupancy(r.occupancy() == null ? Occupancy.OWNER : r.occupancy());
            m.setCreatedAt(Instant.now());
            memberships.save(m);
        }
        return new AuthResponse(jwt.issue(user.getId()), mapper.toDto(user));
    }

    /**
     * Résident importé par l’administrateur (compte sans mot de passe) : il active son compte en
     * s’inscrivant avec le même e-mail et le code d’un de ses logements. Sans ce code, l’adresse
     * est simplement « déjà utilisée », comme pour tout autre compte.
     */
    private User activateInvitation(String email, Unit unit, RegisterResidentRequest r) {
        User user = users.findByEmailIgnoreCase(email).orElse(null);
        if (user == null || user.getPasswordHash() != null || user.getRole() != Role.RESIDENT || unit == null) {
            return null;
        }
        UUID unitId = unit.getId();
        if (memberships.findForUser(user.getId()).stream().noneMatch(m -> m.getUnit().getId().equals(unitId))) {
            return null;
        }
        user.setPasswordHash(passwords.encode(r.password()));
        user.setFullName(r.fullName().trim());
        if (r.phone() != null && !r.phone().isBlank()) {
            user.setPhone(r.phone().trim());
        }
        return user;
    }

    @Override
    @Transactional
    public AuthResponse registerStaff(RegisterStaffRequest r) {
        User user = newUser(r.fullName(), normalize(r.email()), r.password(), null, Role.PENDING_STAFF);
        if (r.agencyId() != null) {
            // Agence choisie dans la demande ; l’administrateur la confirme en validant le compte.
            user.setAgency(agencies.findById(r.agencyId()).orElseThrow(() -> ApiException.notFound("Agence")));
        }
        return new AuthResponse(jwt.issue(user.getId()), mapper.toDto(user));
    }

    @Override
    @Transactional
    public AuthResponse login(LoginRequest r) {
        String email = normalize(r.email());
        attempts.checkAllowed(email);
        User user = users.findByEmailIgnoreCase(email).orElse(null);
        if (user == null) {
            passwords.matches(r.password(), dummyHash);
        }
        boolean ok = user != null && user.getPasswordHash() != null && passwords.matches(r.password(), user.getPasswordHash());
        if (!ok) {
            attempts.recordFailure(email);
            throw new ApiException(HttpStatus.UNAUTHORIZED, "invalid_credentials", "E-mail ou mot de passe incorrect");
        }
        attempts.recordSuccess(email);
        if (costOf(user.getPasswordHash()) > com.immoagency.security.PasswordConfig.BCRYPT_COST) {
            // Hachage d’avant la baisse du coût : recalculé une fois, les connexions suivantes sont plus rapides.
            user.setPasswordHash(passwords.encode(r.password()));
        }
        return new AuthResponse(jwt.issue(user.getId()), mapper.toDto(user));
    }

    @Override
    @Transactional(readOnly = true)
    public UserDto me() {
        return mapper.toDto(users.findById(CurrentUser.get().id()).orElseThrow(() -> ApiException.notFound("Compte")));
    }

    @Override
    @Transactional(isolation = Isolation.SERIALIZABLE)
    public boolean bootstrapAdmin() {
        User user = users.findById(CurrentUser.get().id()).orElseThrow(() -> ApiException.notFound("Compte"));
        if (user.getRole() != Role.PENDING_STAFF) {
            throw ApiException.forbidden();
        }
        if (users.countByRole(Role.ADMIN) > 0) {
            return false;
        }
        user.setRole(Role.ADMIN);
        return true;
    }

    @Override
    @Transactional
    public void requestPasswordReset(PasswordResetRequest r) {
        // Même réponse que l’adresse existe ou non : on ne révèle pas quels comptes existent.
        users.findByEmailIgnoreCase(normalize(r.email())).ifPresent(user -> {
            String token = tokens.newToken();
            PasswordResetToken t = new PasswordResetToken();
            t.setUser(user);
            t.setTokenHash(tokens.hash(token));
            t.setExpiresAt(Instant.now().plus(RESET_TTL));
            resetTokens.save(t);
            mail.sendPasswordReset(user.getEmail(), user.getFullName(), frontendUrl + "/reinitialiser?token=" + token);
        });
    }

    @Override
    @Transactional
    public void confirmPasswordReset(PasswordResetConfirm r) {
        PasswordResetToken t = resetTokens.findByTokenHash(tokens.hash(r.token()))
                .filter(x -> x.getUsedAt() == null && x.getExpiresAt().isAfter(Instant.now()))
                .orElseThrow(() -> ApiException.badRequest("invalid_token", "Lien expiré ou déjà utilisé"));
        t.setUsedAt(Instant.now());
        t.getUser().setPasswordHash(passwords.encode(r.password()));
    }

    /** Coût BCrypt lu dans le hachage ($2a$12$…), ou 0 s’il est illisible. */
    private static int costOf(String hash) {
        if (hash == null || hash.length() < 7 || hash.charAt(0) != '$') return 0;
        try {
            return Integer.parseInt(hash.substring(4, 6));
        } catch (NumberFormatException e) {
            return 0;
        }
    }
}
