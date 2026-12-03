package com.immoagency.service.impl;

import com.immoagency.entity.*;
import com.immoagency.entity.enums.ListingKind;
import com.immoagency.entity.enums.ListingTransaction;
import com.immoagency.repository.*;
import com.immoagency.service.DemoDataService;
import java.math.BigDecimal;
import java.time.Instant;
import java.util.Set;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/**
 * Données fictives pour une démonstration ; codes logement fixes (BAHIA12A…). Sans effet si déjà chargées.
 * Avec app.demo.showcase (par défaut), ajoute le jeu « vitrine » : plus de résidences, de résidents et d’activité.
 */
@Service
public class DemoDataServiceImpl implements DemoDataService {

    private final ResidenceRepository residences;
    private final BuildingRepository buildings;
    private final UnitRepository units;
    private final TechnicianRepository technicians;
    private final AnnouncementRepository announcements;
    private final ListingRepository listings;
    private final DemoShowcaseLoader showcase;
    private final AgencyRepository agencies;
    private final boolean showcaseEnabled;

    public DemoDataServiceImpl(ResidenceRepository residences, BuildingRepository buildings, UnitRepository units,
            TechnicianRepository technicians, AnnouncementRepository announcements, ListingRepository listings, DemoShowcaseLoader showcase,
            AgencyRepository agencies,
            @org.springframework.beans.factory.annotation.Value("${app.demo.showcase:true}") boolean showcaseEnabled) {
        this.showcase = showcase;
        this.agencies = agencies;
        this.showcaseEnabled = showcaseEnabled;
        this.residences = residences;
        this.buildings = buildings;
        this.units = units;
        this.technicians = technicians;
        this.announcements = announcements;
        this.listings = listings;
    }

    @Override
    @Transactional
    public void load() {
        if (!units.existsByAccessCode("BAHIA12A")) {
            loadBase();
        }
        if (showcaseEnabled) {
            showcase.load();
        }
    }

    private void loadBase() {
        Agency horizon = agency("Agence Horizon", "Alger", "+213 21 00 00 00", "contact@horizon.example.com");
        Agency ouest = agency("Immobilière de l’Ouest", "Oran", "+213 41 00 00 00", "contact@ouest.example.com");
        Residence bahia = residence(horizon, "Résidence El Bahia", "12 Boulevard des Palmiers", "Alger", "+213 21 00 00 00", "contact@example.com",
                "+213 21 00 00 99", "+213 5 00 00 00 10", Set.of("elevator", "parking", "concierge", "security"), "sand", "block", 5);
        Residence jardins = residence(ouest, "Les Jardins d’Oran", "8 Rue des Orangers", "Oran", "+213 41 00 00 01", "jardins@example.com",
                "+213 41 00 00 99", null, Set.of("garden", "parking", "pool"), "olive", "terrace", 3);
        Building a = building(bahia, "A");
        Building b = building(bahia, "B");
        Building c = building(jardins, "C");
        unit(a, 2, "12", 85, 3, "BAHIA12A");
        unit(a, 3, "14", 92, 4, "BAHIA14A");
        unit(b, 1, "21", 64, 2, "BAHIA21B");
        unit(c, 0, "4", 112, 4, "JARDIN4C");
        technician(horizon, "Karim Belkacem", "plumbing", "+213 5 00 00 01 01", "Plomberie Express");
        technician(horizon, "Yacine Haddad", "electricity", "+213 5 00 00 01 02", null);
        technician(horizon, "Nadia Mansouri", "hvac", "+213 5 00 00 01 03", "Clim Service");
        technician(horizon, "Équipe entretien", "cleaning", "+213 5 00 00 01 04", "Agence Horizon");
        technician(ouest, "Hakim Ouali", "plumbing", "+213 5 00 00 02 01", "Ouest Plomberie");
        technician(ouest, "Sonia Ferhat", "electricity", "+213 5 00 00 02 02", null);
        announcement(bahia, "Coupure d’eau programmée", "انقطاع مبرمج للماء",
                "Une coupure d’eau est prévue jeudi de 8h à 14h dans le bâtiment A pour l’entretien des canalisations.",
                "من المقرر انقطاع الماء يوم الخميس من الساعة 8 إلى 14 في العمارة A لصيانة القنوات.", true);
        announcement(jardins, "Entretien des espaces verts", "صيانة المساحات الخضراء",
                "Les jardiniers interviendront lundi matin. Merci de libérer les allées.", "سيتدخل البستانيون صباح يوم الاثنين. يرجى إخلاء الممرات.", false);
        listing(horizon, "Résidence Les Jardins — T3 lumineux", "إقامة الحدائق — شقة مشرقة من 3 غرف",
                "Appartement traversant avec balcon, cuisine équipée et place de parking en sous-sol.",
                "شقة مزدوجة الواجهة مع شرفة ومطبخ مجهز ومكان لركن السيارة في الطابق السفلي.",
                ListingKind.APARTMENT, ListingTransaction.SALE, "Alger", "Hydra", 82, 3, 2, 14_500_000L, Set.of("elevator", "parking", "security"), "sand", "block", 6);
        listing(ouest, "Résidence Al Noor — T2 rénové", "إقامة النور — شقة من غرفتين مجددة",
                "T2 entièrement rénové, proche des commerces et du tramway.", "شقة من غرفتين مجددة بالكامل، قريبة من المحلات والترامواي.",
                ListingKind.APARTMENT, ListingTransaction.SALE, "Oran", "Centre", 64, 2, 1, 9_800_000L, Set.of("elevator", "concierge"), "terracotta", "block", 4);
        listing(horizon, "Villa avec jardin", "فيلا مع حديقة",
                "Villa familiale sur deux niveaux avec jardin arboré. Prix communiqué sur demande.", "فيلا عائلية من طابقين مع حديقة مشجرة. السعر عند الطلب.",
                ListingKind.HOUSE, ListingTransaction.SALE, "Constantine", null, 240, 6, 4, null, Set.of("garden", "pool", "parking"), "stone", "villa", 2);
        listing(horizon, "Studio meublé à louer", "استوديو مفروش للكراء",
                "Studio meublé idéal pour étudiant ou jeune actif, charges incluses.", "استوديو مفروش مثالي للطلبة أو الموظفين الشباب، التكاليف مشمولة.",
                ListingKind.APARTMENT, ListingTransaction.RENT, "Alger", "Didouche Mourad", 34, 1, null, 45_000L, Set.of("elevator", "security"), "sky", "tower", 8);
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
            a.setCreatedAt(Instant.now());
            DemoAgencyProfiles.fill(a);
            return agencies.save(a);
        });
    }

    private Residence residence(Agency agency, String name, String address, String city, String phone, String email, String emergency, String guard,
            Set<String> amenities, String palette, String style, int floors) {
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
        r.setAmenities(new java.util.HashSet<>(amenities));
        r.setPalette(palette);
        r.setStyle(style);
        r.setFloors(floors);
        r.setCreatedAt(Instant.now());
        return residences.save(r);
    }

    private Building building(Residence r, String name) {
        Building b = new Building();
        b.setResidence(r);
        b.setName(name);
        return buildings.save(b);
    }

    private void unit(Building b, int floor, String number, int area, int rooms, String code) {
        Unit u = new Unit();
        u.setBuilding(b);
        u.setFloor(floor);
        u.setNumber(number);
        u.setAreaSqm(BigDecimal.valueOf(area));
        u.setRooms(rooms);
        u.setAccessCode(code);
        u.setCreatedAt(Instant.now());
        units.save(u);
    }

    private void technician(Agency agency, String name, String trade, String phone, String company) {
        Technician t = new Technician();
        t.setAgency(agency);
        t.setName(name);
        t.setTrade(trade);
        t.setPhone(phone);
        t.setCompany(company);
        t.setActive(true);
        t.setCreatedAt(Instant.now());
        technicians.save(t);
    }

    private void announcement(Residence r, String titleFr, String titleAr, String bodyFr, String bodyAr, boolean important) {
        Announcement a = new Announcement();
        a.setResidence(r);
        a.setAgency(r.getAgency());
        a.setTitleFr(titleFr);
        a.setTitleAr(titleAr);
        a.setBodyFr(bodyFr);
        a.setBodyAr(bodyAr);
        a.setImportant(important);
        a.setPublishedAt(Instant.now());
        announcements.save(a);
    }

    private void listing(Agency agency, String titleFr, String titleAr, String descFr, String descAr, ListingKind kind, ListingTransaction tx, String city,
            String district, int area, int rooms, Integer bedrooms, Long price, Set<String> features, String palette, String style, int floors) {
        Listing l = new Listing();
        l.setAgency(agency);
        l.setTitleFr(titleFr);
        l.setTitleAr(titleAr);
        l.setDescriptionFr(descFr);
        l.setDescriptionAr(descAr);
        l.setKind(kind);
        l.setTransaction(tx);
        l.setCity(city);
        l.setDistrict(district);
        l.setAreaSqm(BigDecimal.valueOf(area));
        l.setRooms(rooms);
        l.setBedrooms(bedrooms);
        l.setPrice(price == null ? null : BigDecimal.valueOf(price));
        l.setFeatures(new java.util.HashSet<>(features));
        l.setPalette(palette);
        l.setStyle(style);
        l.setFloors(floors);
        l.setPublished(true);
        l.setCreatedAt(Instant.now());
        listings.save(l);
    }
}
