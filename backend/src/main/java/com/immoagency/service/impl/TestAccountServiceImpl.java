package com.immoagency.service.impl;

import com.immoagency.config.TestAccountsProperties;
import com.immoagency.config.TestAccountsProperties.Account;
import com.immoagency.entity.Membership;
import com.immoagency.entity.User;
import com.immoagency.entity.enums.Occupancy;
import com.immoagency.entity.enums.Role;
import com.immoagency.repository.MembershipRepository;
import com.immoagency.repository.UnitRepository;
import com.immoagency.repository.UserRepository;
import com.immoagency.service.DemoDataService;
import com.immoagency.service.TestAccountService;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.boot.context.properties.EnableConfigurationProperties;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Instant;
import java.util.Locale;

/** Comptes de test (un par rôle), créés au démarrage si app.test-accounts.enabled=true. */
@Service
@EnableConfigurationProperties(TestAccountsProperties.class)
public class TestAccountServiceImpl implements TestAccountService, ApplicationRunner {

    private static final Logger log = LoggerFactory.getLogger(TestAccountServiceImpl.class);

    private final TestAccountsProperties props;
    private final UserRepository users;
    private final UnitRepository units;
    private final MembershipRepository memberships;
    private final DemoDataService demoData;
    private final PasswordEncoder passwords;

    public TestAccountServiceImpl(TestAccountsProperties props, UserRepository users, UnitRepository units,
                                  MembershipRepository memberships, DemoDataService demoData, PasswordEncoder passwords, com.immoagency.repository.AgencyRepository agencies) {
        this.agencies = agencies;
        this.props = props;
        this.users = users;
        this.units = units;
        this.memberships = memberships;
        this.demoData = demoData;
        this.passwords = passwords;
    }

    @Override
    public void run(ApplicationArguments args) {
        if (props.enabled()) {
            seed();
        }
    }

    private final com.immoagency.repository.AgencyRepository agencies;

    @Override
    @Transactional
    public void seed() {
        if (props.loadDemoData()) {
            demoData.load(); // sans effet si les données de démonstration existent déjà
        }
        for (Account a : props.accounts()) {
            if (a.role() == null || a.email() == null || a.email().isBlank() || a.password() == null || a.password().length() < 8) {
                throw new IllegalStateException("Compte de test incomplet dans app.test-accounts : " + a.email());
            }
            String email = a.email().trim().toLowerCase(Locale.ROOT);
            User u = users.findByEmailIgnoreCase(email).orElseGet(User::new);
            boolean created = u.getId() == null;
            u.setEmail(email);
            u.setFullName(a.fullName() == null || a.fullName().isBlank() ? a.role().name() : a.fullName().trim());
            u.setPasswordHash(passwords.encode(a.password()));
            u.setRole(a.role());
            if (a.agency() != null && !a.agency().isBlank()) {
                u.setAgency(agencyNamed(a.agency().trim()));
            }
            if (created) {
                u.setPrefReportUpdates(true);
                u.setPrefInfoRequests(true);
                u.setPrefAnnouncements(true);
                u.setPrefListings(false);
                u.setCreatedAt(Instant.now());
            }
            u = users.save(u);
            if (a.role() == Role.RESIDENT && a.unitCode() != null && !a.unitCode().isBlank()) {
                linkUnit(u, a);
            }
            log.info("Compte de test {} : {} ({})", created ? "créé" : "mis à jour", email, a.role());
        }
    }

    /** Agence du compte de test, créée si elle n’existe pas encore (données de démonstration désactivées). */
    private com.immoagency.entity.Agency agencyNamed(String name) {
        return agencies.findByNameIgnoreCase(name).orElseGet(() -> {
            com.immoagency.entity.Agency g = new com.immoagency.entity.Agency();
            g.setName(name);
            g.setCreatedAt(Instant.now());
            return agencies.save(g);
        });
    }

    private void linkUnit(User user, Account a) {
        String code = a.unitCode().trim().toUpperCase(Locale.ROOT);
        units.findByAccessCode(code).ifPresentOrElse(unit -> {
            if (!memberships.existsByUserIdAndUnitId(user.getId(), unit.getId())) {
                Membership m = new Membership();
                m.setUser(user);
                m.setUnit(unit);
                m.setOccupancy(a.occupancy() == null ? Occupancy.OWNER : a.occupancy());
                m.setCreatedAt(Instant.now());
                memberships.save(m);
            }
        }, () -> log.warn("Compte de test {} : code logement {} introuvable", user.getEmail(), code));
    }
}
