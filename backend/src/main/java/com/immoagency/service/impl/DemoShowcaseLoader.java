package com.immoagency.service.impl;

import com.immoagency.entity.*;
import com.immoagency.entity.enums.*;
import com.immoagency.repository.*;
import jakarta.persistence.EntityManager;
import java.math.BigDecimal;
import java.time.Duration;
import java.time.Instant;
import java.time.temporal.ChronoUnit;
import java.util.*;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;

/**
 * Jeu de démonstration « vitrine » : plusieurs résidences avec photos, une vingtaine de résidents,
 * des signalements à toutes les étapes, des annonces et des demandes. Chargé une seule fois
 * (repère : le logement SIDIT1A3), en complément des données de base.
 * Les résidents fictifs ont tous le mot de passe {@value #PASSWORD}.
 */
@Component
class DemoShowcaseLoader {

    static final String PASSWORD = "Demo-Resident-2026";
    static final String MARKER = "SIDIT1A3";
    static final String HORIZON = "Agence Horizon";
    static final String OUEST = "Immobilière de l’Ouest";
    static final String EST = "Est Gestion";

    private final ResidenceRepository residences;
    private final BuildingRepository buildings;
    private final UnitRepository units;
    private final UserRepository users;
    private final MembershipRepository memberships;
    private final TechnicianRepository technicians;
    private final ReportRepository reports;
    private final AnnouncementRepository announcements;
    private final ListingRepository listings;
    private final InterestRequestRepository leads;
    private final PasswordEncoder encoder;
    private final EntityManager em;
    private final AgencyRepository agencies;

    private final Map<String, Unit> unitByCode = new HashMap<>();
    private final Map<String, User> residentByUnit = new HashMap<>();
    /** Techniciens par agence puis par métier. */
    private final Map<UUID, Map<String, Technician>> techByTrade = new HashMap<>();
    private Instant now;
    private String passwordHash;

    DemoShowcaseLoader(ResidenceRepository residences, BuildingRepository buildings, UnitRepository units, UserRepository users,
            MembershipRepository memberships, TechnicianRepository technicians, ReportRepository reports, AnnouncementRepository announcements,
            ListingRepository listings, InterestRequestRepository leads, PasswordEncoder encoder, EntityManager em, AgencyRepository agencies) {
        this.agencies = agencies;
        this.residences = residences;
        this.buildings = buildings;
        this.units = units;
        this.users = users;
        this.memberships = memberships;
        this.technicians = technicians;
        this.reports = reports;
        this.announcements = announcements;
        this.listings = listings;
        this.leads = leads;
        this.encoder = encoder;
        this.em = em;
    }

    /** À appeler dans une transaction, après les données de base. */
    void load() {
        if (units.existsByAccessCode(MARKER)) {
            // Démo chargée avant l’arrivée des agences : tout a été confié à la première ; on répartit une fois.
            if (!agencies.existsByNameIgnoreCase(EST)) {
                rebalance();
            }
            // Fiches clients ajoutées après coup : complétées une fois si elles sont encore vides.
            for (String name : List.of(HORIZON, OUEST, EST)) {
                agencies.findByNameIgnoreCase(name).ifPresent(DemoAgencyProfiles::fill);
            }
            return;
        }
        unitByCode.clear();
        residentByUnit.clear();
        techByTrade.clear();
        now = Instant.now().truncatedTo(ChronoUnit.MINUTES);
        passwordHash = encoder.encode(PASSWORD);

        Agency agHorizon = agency(HORIZON, "Alger", "+213 21 00 00 00", "contact@horizon.example.com");
        Agency agOuest = agency(OUEST, "Oran", "+213 41 00 00 00", "contact@ouest.example.com");
        Agency agEst = agency(EST, "Constantine", "+213 31 00 00 00", "contact@estgestion.example.com");

        // Résidences de base : photo, et quelques logements de plus.
        Residence bahia = byName("Résidence El Bahia");
        Residence jardins = byName("Les Jardins d’Oran");
        if (bahia != null) {
            photo(bahia, "block-1");
            units.findByResidence(bahia.getId()).forEach(u -> unitByCode.put(u.getAccessCode(), u));
            Map<String, Building> b = buildingsOf(bahia);
            unit(b.get("A"), 4, "16", 98, 4, "BAHIA16A");
            unit(b.get("B"), 2, "23", 71, 3, "BAHIA23B");
            unit(b.get("B"), 3, "25", 71, 3, "BAHIA25B");
        }
        if (jardins != null) {
            photo(jardins, "terrace-2");
            units.findByResidence(jardins.getId()).forEach(u -> unitByCode.put(u.getAccessCode(), u));
            Building c = buildingsOf(jardins).get("C");
            unit(c, 1, "6", 104, 4, "JARDIN6C");
            unit(c, 2, "8", 96, 3, "JARDIN8C");
        }

        // Nouvelles résidences.
        Residence sidi = residence(agHorizon, "Tours Sidi Yahia", "Chemin Sidi Yahia, Hydra", "Alger", "+213 21 60 10 10", "sidiyahia@example.com",
                "+213 21 60 10 99", "+213 5 50 10 10 10", Set.of("elevator", "parking", "concierge", "security"), "sky", "tower", 12, "tower-1");
        Building t1 = building(sidi, "Tour 1");
        Building t2 = building(sidi, "Tour 2");
        unit(t1, 3, "31", 88, 3, MARKER);
        unit(t1, 5, "52", 120, 4, "SIDIT1B5");
        unit(t1, 8, "84", 135, 5, "SIDIT1C8");
        unit(t2, 2, "22", 76, 3, "SIDIT2A2");
        unit(t2, 6, "63", 92, 3, "SIDIT2B6");
        unit(t2, 9, "95", 150, 5, "SIDIT2C9");

        Residence pins = residence(agHorizon, "Domaine Les Pins", "Route du Chenoua", "Tipaza", "+213 24 40 20 20", "lespins@example.com",
                "+213 24 40 20 99", "+213 5 50 20 20 20", Set.of("garden", "pool", "parking", "security"), "stone", "villa", 2, "villa-2");
        Building lot = building(pins, "Villas");
        unit(lot, 0, "V2", 210, 6, "PINSVIL2");
        unit(lot, 0, "V3", 240, 7, "PINSVIL3");
        unit(lot, 0, "V4", 190, 5, "PINSVIL4");
        unit(lot, 0, "V5", 260, 7, "PINSVIL5");

        Residence seybouse = residence(agEst, "Résidence Seybouse", "Cours de la Révolution", "Annaba", "+213 38 80 30 30", "seybouse@example.com",
                "+213 38 80 30 99", null, Set.of("elevator", "parking", "concierge"), "terracotta", "block", 7, "block-3");
        Building est = building(seybouse, "Est");
        Building ouest = building(seybouse, "Ouest");
        unit(est, 1, "E12", 68, 3, "SEYBE12X");
        unit(est, 3, "E34", 82, 3, "SEYBE34X");
        unit(est, 5, "E56", 95, 4, "SEYBE56X");
        unit(ouest, 2, "O23", 74, 3, "SEYBO23X");
        unit(ouest, 4, "O45", 110, 4, "SEYBO45X");
        unit(ouest, 6, "O67", 58, 2, "SEYBO67X");

        Residence belvedere = residence(agEst, "Le Belvédère", "Boulevard Zighoud Youcef", "Constantine", "+213 31 90 40 40", "belvedere@example.com",
                "+213 31 90 40 99", "+213 5 50 40 40 40", Set.of("elevator", "security", "parking"), "sand", "tower", 9, "tower-3");
        Building tour = building(belvedere, "Tour");
        unit(tour, 2, "21", 79, 3, "BELVD2AX");
        unit(tour, 4, "43", 96, 4, "BELVD4CX");
        unit(tour, 7, "72", 118, 4, "BELVD7BX");
        unit(tour, 9, "91", 160, 5, "BELVD9AX");

        Residence corniche = residence(agOuest, "Les Terrasses de la Corniche", "Front de mer, Aïn El Turck", "Oran", "+213 41 70 50 50",
                "corniche@example.com", "+213 41 70 50 99", null, Set.of("pool", "parking", "garden", "elevator"), "olive", "terrace", 4, "terrace-1");
        Building ter = building(corniche, "Terrasses");
        unit(ter, 1, "T11", 102, 4, "CORNT11X");
        unit(ter, 2, "T22", 115, 4, "CORNT22X");
        unit(ter, 3, "T33", 128, 5, "CORNT33X");

        // Résidents fictifs (jamais dans BAHIA12A, réservé au compte de test).
        resident("Amina Benali", "BAHIA14A", Occupancy.OWNER, 120);
        resident("Yacine Cherif", "BAHIA21B", Occupancy.TENANT, 95);
        resident("Sofiane Kaci", "BAHIA16A", Occupancy.OWNER, 80);
        resident("Lina Boudiaf", "BAHIA23B", Occupancy.TENANT, 60);
        resident("Rachid Ouali", "JARDIN4C", Occupancy.OWNER, 110);
        resident("Meriem Saadi", "JARDIN6C", Occupancy.TENANT, 45);
        resident("Samir Hamdi", MARKER, Occupancy.OWNER, 100);
        resident("Nesrine Djebbar", "SIDIT1B5", Occupancy.OWNER, 88);
        resident("Walid Mebarki", "SIDIT2A2", Occupancy.TENANT, 70);
        resident("Houda Zerrouki", "SIDIT2B6", Occupancy.OWNER, 52);
        resident("Farid Benmansour", "PINSVIL2", Occupancy.OWNER, 130);
        resident("Sarah Aït Ali", "PINSVIL3", Occupancy.OWNER, 75);
        resident("Mourad Taleb", "PINSVIL4", Occupancy.TENANT, 40);
        resident("Imane Bouzid", "SEYBE12X", Occupancy.TENANT, 90);
        resident("Omar Laib", "SEYBE34X", Occupancy.OWNER, 85);
        resident("Selma Rahmani", "SEYBO23X", Occupancy.TENANT, 50);
        resident("Adel Ferhat", "SEYBO45X", Occupancy.OWNER, 35);
        resident("Leila Hadjadj", "BELVD2AX", Occupancy.OWNER, 105);
        resident("Nassim Brahimi", "BELVD4CX", Occupancy.TENANT, 65);
        resident("Kenza Mokrani", "CORNT22X", Occupancy.OWNER, 30);

        // Techniciens : ceux de base, plus deux.
        technician(agOuest, "Mehdi Saïdi", "doors_windows", "+213 5 00 00 01 05", "Menuiserie Saïdi");
        technician(agEst, "Rafik Bensalem", "electricity", "+213 5 00 00 01 06", "Élec Pro Annaba");
        technician(agEst, "Nabil Ghanem", "plumbing", "+213 5 00 00 03 01", "Plomberie de l’Est");
        technician(agEst, "Djamel Aouf", "hvac", "+213 5 00 00 03 02", null);
        technician(agEst, "Lamia Brik", "cleaning", "+213 5 00 00 03 03", "Est Propreté");
        technician(agOuest, "Équipe Ouest Services", "cleaning", "+213 5 00 00 02 03", null);
        technicians.findAll().forEach(t ->
                techByTrade.computeIfAbsent(t.getAgency().getId(), k -> new HashMap<>()).putIfAbsent(t.getTrade(), t));

        reports();
        announcementsAndLeads(agHorizon, bahia, sidi, pins, seybouse, belvedere);
        em.flush();
    }

    /** Répartit une démo déjà chargée entre les trois agences (bases créées avant les agences). */
    private void rebalance() {
        now = Instant.now().truncatedTo(ChronoUnit.MINUTES);
        Agency horizon = agency(HORIZON, "Alger", "+213 21 00 00 00", "contact@horizon.example.com");
        Agency ouest = agency(OUEST, "Oran", "+213 41 00 00 00", "contact@ouest.example.com");
        Agency est = agency(EST, "Constantine", "+213 31 00 00 00", "contact@estgestion.example.com");
        Map<String, Agency> byResidence = Map.of("Les Jardins d’Oran", ouest, "Les Terrasses de la Corniche", ouest,
                "Résidence Seybouse", est, "Le Belvédère", est);
        residences.findAll().forEach(r -> {
            Agency target = byResidence.get(r.getName());
            if (target != null) {
                r.setAgency(target);
            }
        });
        Map<String, Agency> byTechnician = Map.of("Mehdi Saïdi", ouest, "Rafik Bensalem", est);
        technicians.findAll().forEach(t -> {
            Agency target = byTechnician.get(t.getName());
            if (target != null) {
                t.setAgency(target);
            }
        });
        technician(ouest, "Hakim Ouali", "plumbing", "+213 5 00 00 02 01", "Ouest Plomberie");
        technician(ouest, "Sonia Ferhat", "electricity", "+213 5 00 00 02 02", null);
        technician(ouest, "Équipe Ouest Services", "cleaning", "+213 5 00 00 02 03", null);
        technician(est, "Nabil Ghanem", "plumbing", "+213 5 00 00 03 01", "Plomberie de l’Est");
        technician(est, "Djamel Aouf", "hvac", "+213 5 00 00 03 02", null);
        technician(est, "Lamia Brik", "cleaning", "+213 5 00 00 03 03", "Est Propreté");
        listings.findAll().forEach(l -> {
            if ("Oran".equals(l.getCity())) {
                l.setAgency(ouest);
            }
        });
        announcements.findAll().forEach(a -> {
            if (a.getResidence() != null) {
                a.setAgency(a.getResidence().getAgency());
            } else if (a.getTitleFr().startsWith("Nouvelle application")) {
                a.setAgency(null);
            }
        });
        em.flush();
    }

    private void reports() {
        // Nouveaux, pas encore pris en charge.
        report("SEYBO45X", ReportCategory.WATER_LEAK, "Infiltration au plafond de la salle de bain",
                "Une tache d’humidité s’agrandit au plafond depuis hier soir, l’eau goutte par moments.", LocationInProperty.BATHROOM,
                Urgency.URGENT, 0.1, ReportStatus.SUBMITTED);
        report("CORNT22X", ReportCategory.ELECTRICITY, "Disjoncteur qui saute",
                "Le disjoncteur général saute dès que le four et la machine à laver fonctionnent ensemble.", LocationInProperty.KITCHEN,
                Urgency.NORMAL, 0.3, ReportStatus.SUBMITTED);
        report("BELVD4CX", ReportCategory.COMMON_AREAS, "Ascenseur bloqué au 4e étage",
                "L’ascenseur reste bloqué portes ouvertes au 4e étage depuis ce matin.", LocationInProperty.COMMON_AREA,
                Urgency.URGENT, 0.05, ReportStatus.SUBMITTED);
        report("PINSVIL4", ReportCategory.OTHER, "Portail automatique lent",
                "Le portail met près d’une minute à s’ouvrir et s’arrête parfois à mi-course.", LocationInProperty.ENTRANCE,
                Urgency.LOW, 0.8, ReportStatus.SUBMITTED);
        // En cours d’examen.
        report("BAHIA16A", ReportCategory.DOORS_WINDOWS, "Fenêtre du salon qui ne ferme plus",
                "La poignée tourne dans le vide, impossible de fermer la fenêtre du salon.", LocationInProperty.LIVING_ROOM,
                Urgency.NORMAL, 1.5, ReportStatus.UNDER_REVIEW);
        report("SIDIT2B6", ReportCategory.HVAC, "Climatisation sans froid",
                "La climatisation de la chambre souffle de l’air tiède malgré le réglage à 20 °C.", LocationInProperty.BEDROOM,
                Urgency.NORMAL, 2, ReportStatus.UNDER_REVIEW);
        // Intervention planifiée.
        report("SIDIT1B5", ReportCategory.PLUMBING, "Chasse d’eau qui coule en continu",
                "La chasse d’eau des toilettes coule en permanence, le réservoir ne se remplit jamais.", LocationInProperty.BATHROOM,
                Urgency.NORMAL, 3, ReportStatus.IN_PROGRESS);
        report("SEYBE34X", ReportCategory.ELECTRICITY, "Prises de la cuisine sans courant",
                "Aucune prise de la cuisine ne fonctionne depuis l’orage de dimanche.", LocationInProperty.KITCHEN,
                Urgency.URGENT, 2.5, ReportStatus.IN_PROGRESS);
        report("JARDIN6C", ReportCategory.CLEANING, "Nettoyage de la cage d’escalier",
                "Des gravats ont été laissés dans l’escalier après des travaux au 2e étage.", LocationInProperty.COMMON_AREA,
                Urgency.LOW, 4, ReportStatus.IN_PROGRESS);
        Report reply = report("BAHIA23B", ReportCategory.WATER_LEAK, "Fuite au niveau du chauffe-eau",
                "Une petite flaque se forme chaque matin sous le chauffe-eau.", LocationInProperty.BATHROOM, Urgency.NORMAL, 5,
                ReportStatus.IN_PROGRESS);
        residentMessage(reply, "Le technicien peut-il venir plutôt l’après-midi ? Je travaille le matin.", 0.2);
        reply.setResidentActivityKind(ResidentActivity.REPLY);
        reply.setResidentActivityAt(now.minus(hours(5)));
        // En attente d’une réponse du résident.
        Report info = report("PINSVIL2", ReportCategory.STRUCTURAL, "Fissure sur le mur du jardin",
                "Une fissure d’environ un mètre est apparue sur le mur de clôture côté jardin.", LocationInProperty.OTHER,
                Urgency.NORMAL, 6, ReportStatus.AWAITING_RESIDENT);
        agencyMessage(info, "Pouvez-vous nous envoyer une photo de la fissure avec un objet pour l’échelle ?", true, 5);
        // Résolus, en attente de l’avis du résident.
        report("SIDIT2A2", ReportCategory.DOORS_WINDOWS, "Porte d’entrée qui frotte",
                "La porte d’entrée frotte au sol et force à la fermeture.", LocationInProperty.ENTRANCE, Urgency.LOW, 9, ReportStatus.RESOLVED);
        report("SEYBE12X", ReportCategory.PLUMBING, "Évier de la cuisine bouché",
                "L’eau ne s’écoule plus dans l’évier, même après un débouchant.", LocationInProperty.KITCHEN, Urgency.NORMAL, 7,
                ReportStatus.RESOLVED);
        // Clôturés avec avis.
        closed("BAHIA14A", ReportCategory.ELECTRICITY, "Éclairage du parking en panne",
                "La moitié des néons du parking ne s’allument plus.", LocationInProperty.PARKING, 20, 5, "Rapide et efficace, merci !");
        closed("BAHIA21B", ReportCategory.HVAC, "Radiateur froid dans la chambre",
                "Le radiateur de la chambre reste froid alors que les autres chauffent.", LocationInProperty.BEDROOM, 28, 4, "Bon travail, technicien ponctuel.");
        closed("JARDIN4C", ReportCategory.WATER_LEAK, "Fuite sur la terrasse",
                "De l’eau s’infiltre sous la porte-fenêtre de la terrasse quand il pleut.", LocationInProperty.BALCONY, 35, 5, null);
        closed(MARKER, ReportCategory.COMMON_AREAS, "Interphone du hall hors service",
                "L’interphone du hall n’appelle plus les appartements de la tour 1.", LocationInProperty.COMMON_AREA, 18, 3,
                "Réparé, mais il a fallu relancer deux fois.");
        closed("PINSVIL3", ReportCategory.PLUMBING, "Pompe de la piscine bruyante",
                "La pompe de filtration de la piscine fait un bruit métallique fort.", LocationInProperty.OTHER, 25, 5, "Parfait.");
        closed("BELVD2AX", ReportCategory.DOORS_WINDOWS, "Volet roulant bloqué",
                "Le volet roulant de la chambre est bloqué à moitié.", LocationInProperty.BEDROOM, 14, 4, null);
        closed("SEYBO23X", ReportCategory.CLEANING, "Local poubelles à désinfecter",
                "Odeurs fortes dans le local poubelles du bâtiment Ouest.", LocationInProperty.COMMON_AREA, 11, 4, "Merci pour la réactivité.");
        // Refusé (hors du périmètre de l’agence).
        Report rejected = report("BAHIA16A", ReportCategory.OTHER, "Bruit des voisins le soir",
                "Les voisins du dessus font du bruit après 23 h presque tous les soirs.", LocationInProperty.OTHER, Urgency.LOW, 12,
                ReportStatus.REJECTED);
        rejected.getEvents().getLast().setNote("Les troubles de voisinage relèvent du règlement de copropriété : un rappel a été affiché dans le hall.");
    }

    private void closed(String code, ReportCategory category, String title, String description, LocationInProperty location, double daysAgo,
            int rating, String comment) {
        Report r = report(code, category, title, description, location, Urgency.NORMAL, daysAgo, ReportStatus.RESOLVED);
        Instant feedbackAt = r.getResolvedAt().plus(hours(20));
        r.setFeedbackRating(rating);
        r.setFeedbackComment(comment);
        r.setFeedbackAt(feedbackAt);
        r.setResidentActivityKind(ResidentActivity.FEEDBACK);
        r.setResidentActivityAt(feedbackAt);
        agencyEvent(r, ReportStatus.CLOSED, null, null, null, feedbackAt.plus(hours(2)));
    }

    /** Signalement avec l’historique complet jusqu’au statut voulu. */
    private Report report(String code, ReportCategory category, String title, String description, LocationInProperty location, Urgency urgency,
            double daysAgo, ReportStatus status) {
        Unit unit = unitByCode.get(code);
        User resident = residentByUnit.get(code);
        Instant created = now.minus(Duration.ofMinutes((long) (daysAgo * 24 * 60)));
        Report r = new Report();
        r.setId(UUID.randomUUID());
        r.setNumber(reports.nextNumber());
        r.setUnit(unit);
        r.setResident(resident);
        r.setCategory(category);
        r.setTitle(title);
        r.setDescription(description);
        r.setLocation(location);
        r.setUrgency(urgency);
        r.setStatus(ReportStatus.SUBMITTED);
        r.setCreatedAt(created);
        r.setUpdatedAt(created);
        ReportEvent first = new ReportEvent();
        first.setReport(r);
        first.setStatus(ReportStatus.SUBMITTED);
        first.setSource(EventSource.RESIDENT);
        first.setActor(resident);
        first.setAt(created);
        r.getEvents().add(first);

        if (status != ReportStatus.SUBMITTED) {
            Instant reviewed = later(created, 2);
            agencyEvent(r, status == ReportStatus.REJECTED ? ReportStatus.REJECTED : ReportStatus.UNDER_REVIEW, null, null, null, reviewed);
            if (status != ReportStatus.UNDER_REVIEW && status != ReportStatus.REJECTED) {
                Technician tech = techFor(category, unit.getBuilding().getResidence().getAgency());
                Instant planned = later(created, 6);
                // Interventions encore à venir pour les dossiers en cours ; passées pour les autres.
                // (les deux plus récents dans la journée, pour remplir « Interventions du jour »).
                Instant visit = status == ReportStatus.IN_PROGRESS
                        ? now.plus(Duration.ofHours(daysAgo < 3.5 ? 2 : 20 + (long) (daysAgo * 9) % 60)).truncatedTo(ChronoUnit.HOURS)
                        : created.plus(Duration.ofHours(30)).truncatedTo(ChronoUnit.HOURS);
                r.setAssignee(tech);
                r.setScheduledAt(visit);
                agencyEvent(r, ReportStatus.IN_PROGRESS, "timeline.notes.technicianScheduled", label(tech), visit, planned);
                if (status == ReportStatus.AWAITING_RESIDENT) {
                    agencyEvent(r, ReportStatus.AWAITING_RESIDENT, null, null, null, later(created, 20));
                }
                if (status == ReportStatus.RESOLVED) {
                    Instant done = visit.plus(hours(3));
                    agencyEvent(r, ReportStatus.RESOLVED, "Intervention terminée, merci de confirmer.", null, null, done);
                    r.setResolvedAt(done);
                }
            }
        }
        em.persist(r);
        return r;
    }

    /** Ajoute une entrée d’historique côté agence, sans jamais dépasser l’instant présent. */
    private void agencyEvent(Report r, ReportStatus status, String note, String technicianName, Instant scheduledAt, Instant at) {
        Instant when = at.isAfter(now) ? now.minus(Duration.ofMinutes(r.getEvents().size())) : at;
        ReportEvent e = new ReportEvent();
        e.setReport(r);
        e.setStatus(status);
        e.setNote(note);
        e.setSource(EventSource.AGENCY);
        e.setTechnicianName(technicianName);
        e.setScheduledAt(scheduledAt);
        e.setAt(when);
        r.getEvents().add(e);
        r.setStatus(status);
        r.setUpdatedAt(when);
    }

    private void agencyMessage(Report r, String body, boolean infoRequest, double daysAgo) {
        ReportMessage m = message(r, AuthorKind.AGENCY, null, "Agence Horizon", body, daysAgo);
        m.setInfoRequest(infoRequest);
    }

    private void residentMessage(Report r, String body, double daysAgo) {
        message(r, AuthorKind.RESIDENT, r.getResident(), r.getResident().getFullName(), body, daysAgo);
    }

    private ReportMessage message(Report r, AuthorKind kind, User author, String name, String body, double daysAgo) {
        ReportMessage m = new ReportMessage();
        m.setReport(r);
        m.setAuthorKind(kind);
        m.setAuthor(author);
        m.setAuthorName(name);
        m.setBody(body);
        m.setAt(now.minus(Duration.ofMinutes((long) (daysAgo * 24 * 60))));
        r.getMessages().add(m);
        em.persist(m);
        return m;
    }

    private void announcementsAndLeads(Agency horizon, Residence bahia, Residence sidi, Residence pins, Residence seybouse, Residence belvedere) {
        announcement(null, null, "Nouvelle application de suivi", "تطبيق جديد للمتابعة",
                "Signalez un problème, suivez l’intervention et échangez avec l’agence directement depuis votre téléphone.",
                "أبلغوا عن أي مشكل وتابعوا التدخل وتواصلوا مع الوكالة مباشرة من هاتفكم.", false, 21);
        announcement(null, horizon, "Horaires de l’agence pendant les fêtes", "مواعيد الوكالة خلال الأعياد",
                "L’agence sera ouverte de 9 h à 13 h du 30 décembre au 2 janvier. Les urgences restent assurées 24 h/24.",
                "ستفتح الوكالة من 9 إلى 13 من 30 ديسمبر إلى 2 جانفي. تبقى الطوارئ مضمونة على مدار الساعة.", true, 1);
        if (bahia != null) {
            announcement(bahia, null, "Assemblée générale des copropriétaires", "الجمعية العامة للملاك",
                    "L’assemblée générale annuelle aura lieu le 15 décembre à 18 h dans la salle commune du bâtiment A.",
                    "ستنعقد الجمعية العامة السنوية يوم 15 ديسمبر على الساعة 18 في القاعة المشتركة للعمارة A.", false, 4);
        }
        announcement(sidi, null, "Maintenance des ascenseurs", "صيانة المصاعد",
                "Les ascenseurs de la tour 2 seront à l’arrêt mardi de 9 h à 12 h pour la visite annuelle.",
                "ستتوقف مصاعد البرج 2 يوم الثلاثاء من 9 إلى 12 للفحص السنوي.", true, 2);
        announcement(pins, null, "Ouverture de la piscine", "افتتاح المسبح",
                "La piscine est de nouveau accessible de 8 h à 20 h. Merci de respecter le règlement affiché.",
                "المسبح متاح من جديد من 8 إلى 20. يرجى احترام النظام المعلق.", false, 9);
        announcement(seybouse, null, "Désinsectisation des parties communes", "مكافحة الحشرات في الأجزاء المشتركة",
                "Une désinsectisation des caves et des halls aura lieu jeudi matin.",
                "ستتم عملية مكافحة الحشرات في الأقبية والمداخل صباح الخميس.", false, 6);
        announcement(belvedere, null, "Nouveau gardien de nuit", "حارس ليلي جديد",
                "Un gardien est désormais présent de 20 h à 6 h. Son numéro figure dans la fiche de la résidence.",
                "يتواجد الآن حارس من 20 إلى 6. رقمه موجود في بطاقة الإقامة.", false, 13);

        List<Listing> published = listings.findByPublishedTrueOrderByCreatedAtDesc();
        String[] photos = {"block-4", "villa-4", "villa-3", "tower-2"};
        for (int i = 0; i < published.size(); i++) {
            if (published.get(i).getPhoto() == null) {
                published.get(i).setPhoto(photos[i % photos.length]);
            }
        }
        if (!published.isEmpty()) {
            lead(published.get(0), "Hichem Bouaziz", "+213 5 51 23 45 67", "hichem@example.com", "Le prix est-il négociable ?", ContactPreference.PHONE, 2);
            lead(published.get(Math.min(1, published.size() - 1)), "Asma Kherbache", "+213 6 61 98 76 54", "asma@example.com",
                    "Je souhaite visiter le bien ce week-end.", ContactPreference.EMAIL, 3);
            lead(published.get(published.size() - 1), "Riad Mansouri", "+213 7 70 11 22 33", null,
                    "Disponible à partir de quand ?", ContactPreference.PHONE, 5);
        }
    }

    /** r : une résidence ; sinon toutes les résidences de l’agence ; sans agence, toutes les agences. */
    private void announcement(Residence r, Agency agencyWide, String titleFr, String titleAr, String bodyFr, String bodyAr, boolean important, double daysAgo) {
        Announcement a = new Announcement();
        Agency agency = r != null ? r.getAgency() : agencyWide;
        a.setResidence(r);
        a.setAgency(agency);
        a.setTitleFr(titleFr);
        a.setTitleAr(titleAr);
        a.setBodyFr(bodyFr);
        a.setBodyAr(bodyAr);
        a.setImportant(important);
        a.setPublishedAt(now.minus(Duration.ofMinutes((long) (daysAgo * 24 * 60))));
        a.setRecipients(r != null ? memberships.findUserIdsInResidence(r.getId()).size()
                : agency != null ? memberships.findUserIdsInAgency(agency.getId()).size() : memberships.findAllUserIds().size());
        announcements.save(a);
    }

    private void lead(Listing l, String name, String phone, String email, String message, ContactPreference pref, double daysAgo) {
        InterestRequest q = new InterestRequest();
        q.setListing(l);
        q.setName(name);
        q.setPhone(phone);
        q.setEmail(email);
        q.setMessage(message);
        q.setPreferredContact(pref);
        q.setAt(now.minus(Duration.ofMinutes((long) (daysAgo * 24 * 60))));
        leads.save(q);
    }

    private Residence byName(String name) {
        return residences.findAllByOrderByNameAsc().stream().filter(r -> r.getName().equals(name)).findFirst().orElse(null);
    }

    private Map<String, Building> buildingsOf(Residence r) {
        Map<String, Building> m = new HashMap<>();
        buildings.findAll().stream().filter(b -> b.getResidence().getId().equals(r.getId())).forEach(b -> m.put(b.getName(), b));
        return m;
    }

    private static void photo(Residence r, String photo) {
        if (r.getPhoto() == null) {
            r.setPhoto(photo);
        }
    }

    private Agency agency(String name, String city, String phone, String email) {
        // Agence existante : sa fiche client fictive est complétée si elle est encore vide.
        return agencies.findByNameIgnoreCase(name).map(existing -> {
            DemoAgencyProfiles.fill(existing);
            return agencies.save(existing);
        }).orElseGet(() -> {
            Agency a = new Agency();
            a.setName(name);
            a.setCity(city);
            a.setPhone(phone);
            a.setEmail(email);
            a.setCreatedAt(now);
            DemoAgencyProfiles.fill(a);
            return agencies.save(a);
        });
    }

    private Residence residence(Agency agency, String name, String address, String city, String phone, String email, String emergency, String guard,
            Set<String> amenities, String palette, String style, int floors, String photo) {
        Residence r = new Residence();
        r.setAgency(agency);
        r.setName(name);
        r.setAddress(address);
        r.setCity(city);
        r.setManagerName("Agence Horizon");
        r.setPhone(phone);
        r.setEmail(email);
        r.setEmergencyPhone(emergency);
        r.setGuardPhone(guard);
        r.setAmenities(new HashSet<>(amenities));
        r.setPalette(palette);
        r.setStyle(style);
        r.setFloors(floors);
        r.setPhoto(photo);
        r.setCreatedAt(now);
        return residences.save(r);
    }

    private Building building(Residence r, String name) {
        Building b = new Building();
        b.setResidence(r);
        b.setName(name);
        return buildings.save(b);
    }

    private void unit(Building b, int floor, String number, int area, int rooms, String code) {
        if (b == null || units.existsByAccessCode(code)) {
            return;
        }
        Unit u = new Unit();
        u.setBuilding(b);
        u.setFloor(floor);
        u.setNumber(number);
        u.setAreaSqm(BigDecimal.valueOf(area));
        u.setRooms(rooms);
        u.setAccessCode(code);
        u.setCreatedAt(now);
        unitByCode.put(code, units.save(u));
    }

    private void resident(String fullName, String code, Occupancy occupancy, int daysAgo) {
        Unit unit = unitByCode.get(code);
        if (unit == null) {
            return;
        }
        String email = slug(fullName) + "@demo.immo-agency.test";
        User u = users.findByEmailIgnoreCase(email).orElseGet(() -> {
            User n = new User();
            n.setEmail(email);
            n.setPasswordHash(passwordHash);
            n.setFullName(fullName);
            n.setPhone("+213 5 5" + String.format("%07d", Math.abs(fullName.hashCode()) % 10_000_000));
            n.setRole(Role.RESIDENT);
            n.setPrefReportUpdates(true);
            n.setPrefInfoRequests(true);
            n.setPrefAnnouncements(true);
            n.setCreatedAt(now.minus(Duration.ofDays(daysAgo)));
            return users.save(n);
        });
        if (!memberships.existsByUserIdAndUnitId(u.getId(), unit.getId())) {
            Membership m = new Membership();
            m.setUser(u);
            m.setUnit(unit);
            m.setOccupancy(occupancy);
            m.setCreatedAt(now.minus(Duration.ofDays(daysAgo)));
            memberships.save(m);
        }
        residentByUnit.put(code, u);
    }

    private void technician(Agency agency, String name, String trade, String phone, String company) {
        if (technicians.findAll().stream().anyMatch(t -> t.getName().equals(name))) {
            return;
        }
        Technician t = new Technician();
        t.setAgency(agency);
        t.setName(name);
        t.setTrade(trade);
        t.setPhone(phone);
        t.setCompany(company);
        t.setActive(true);
        t.setCreatedAt(now);
        technicians.save(t);
    }

    private Technician techFor(ReportCategory category, Agency agency) {
        String trade = switch (category) {
            case WATER_LEAK, PLUMBING -> "plumbing";
            case ELECTRICITY -> "electricity";
            case HVAC -> "hvac";
            case DOORS_WINDOWS, STRUCTURAL -> "doors_windows";
            default -> "cleaning";
        };
        Map<String, Technician> own = techByTrade.get(agency.getId());
        return own.getOrDefault(trade, own.values().iterator().next());
    }

    private static String label(Technician t) {
        return t.getCompany() == null || t.getCompany().isBlank() ? t.getName() : t.getName() + " (" + t.getCompany() + ")";
    }

    private static Instant later(Instant from, long hours) {
        return from.plus(Duration.ofHours(hours));
    }

    private static Duration hours(long h) {
        return Duration.ofHours(h);
    }

    private static String slug(String name) {
        String ascii = java.text.Normalizer.normalize(name, java.text.Normalizer.Form.NFD).replaceAll("\\p{M}", "");
        return ascii.toLowerCase(Locale.ROOT).replaceAll("[^a-z]+", ".").replaceAll("^\\.|\\.$", "");
    }
}
