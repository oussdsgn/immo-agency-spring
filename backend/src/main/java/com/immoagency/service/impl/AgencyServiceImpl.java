package com.immoagency.service.impl;

import com.immoagency.dto.admin.AgencyDocumentDto;
import com.immoagency.dto.admin.AgencyDto;
import com.immoagency.dto.admin.AgencyRequest;
import com.immoagency.dto.admin.AgencyStatusRequest;
import com.immoagency.entity.Agency;
import com.immoagency.entity.AgencyDocument;
import com.immoagency.entity.AgencyImage;
import com.immoagency.entity.enums.ReportStatus;
import com.immoagency.exception.ApiException;
import com.immoagency.repository.*;
import com.immoagency.security.CurrentUser;
import com.immoagency.service.AgencyService;
import com.immoagency.service.PhotoService;
import java.time.Instant;
import java.util.*;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@Transactional
public class AgencyServiceImpl implements AgencyService {

    private static final List<ReportStatus> OPEN = Arrays.stream(ReportStatus.values()).filter(ReportStatus::isOpen).toList();
    static final Set<String> CATEGORIES = Set.of("CONTRACT", "AMENDMENT", "LEGAL", "INVOICE", "OTHER");
    static final int MAX_DOCUMENT_BYTES = 5 * 1024 * 1024;
    private static final int MAX_DOCUMENTS = 50;

    private final AgencyRepository agencies;
    private final ResidenceRepository residences;
    private final UnitRepository units;
    private final MembershipRepository memberships;
    private final UserRepository users;
    private final ReportRepository reports;
    private final AgencyImageRepository images;
    private final AgencyDocumentRepository documents;
    private final PhotoService photos;

    public AgencyServiceImpl(AgencyRepository agencies, ResidenceRepository residences, UnitRepository units, MembershipRepository memberships,
            UserRepository users, ReportRepository reports, AgencyImageRepository images, AgencyDocumentRepository documents, PhotoService photos) {
        this.agencies = agencies;
        this.residences = residences;
        this.units = units;
        this.memberships = memberships;
        this.users = users;
        this.reports = reports;
        this.images = images;
        this.documents = documents;
        this.photos = photos;
    }

    @Override
    @Transactional(readOnly = true)
    public List<AgencyDto> list() {
        Map<UUID, Long> res = toMap(residences.countPerAgency());
        Map<UUID, Long> uni = toMap(units.countPerAgency());
        Map<UUID, Long> people = toMap(memberships.countResidentsPerAgency());
        Map<UUID, Long> agents = toMap(users.countAgentsPerAgency());
        Map<UUID, Long> open = toMap(reports.countPerAgency(OPEN));
        Map<UUID, Long> docs = toMap(documents.countPerAgency());
        return agencies.findAllByOrderByNameAsc().stream().map(a -> {
            UUID id = a.getId();
            return new AgencyDto(id, a.getName(), a.getCity(), a.getPhone(), a.getEmail(), a.getAddress(), a.getWebsite(), a.getCreatedAt(),
                    a.getLegalName(), a.getLegalForm(), a.getRcNumber(), a.getNif(), a.getNis(), a.getTaxArticle(), a.getLegalRepName(), a.getLegalRepTitle(),
                    a.getContactName(), a.getContactPhone(), a.getContactEmail(),
                    a.getContractNumber(), a.getContractPlan(), a.getContractStart(), a.getContractEnd(), a.isContractAutoRenew(),
                    a.getMonthlyFee(), a.getBillingEmail(), a.getNotes(), a.getLogoVersion(), a.getCoverVersion(),
                    a.isActive(), a.getSuspendedAt(), a.getSuspensionReason(),
                    res.getOrDefault(id, 0L), uni.getOrDefault(id, 0L), people.getOrDefault(id, 0L), agents.getOrDefault(id, 0L),
                    open.getOrDefault(id, 0L), docs.getOrDefault(id, 0L));
        }).toList();
    }

    @Override
    @Transactional(readOnly = true)
    public AgencyDto get(UUID id) {
        return list().stream().filter(d -> d.id().equals(id)).findFirst().orElseThrow(() -> ApiException.notFound("Agence"));
    }

    @Override
    public AgencyDto create(AgencyRequest r) {
        Agency a = new Agency();
        a.setCreatedAt(Instant.now());
        apply(a, r);
        agencies.saveAndFlush(a);
        applyImages(a, r);
        return one(a.getId());
    }

    @Override
    public AgencyDto update(UUID id, AgencyRequest r) {
        Agency a = find(id);
        apply(a, r);
        applyImages(a, r);
        return one(id);
    }

    @Override
    public AgencyDto setStatus(UUID id, AgencyStatusRequest r) {
        Agency a = find(id);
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
        Agency a = find(id);
        if (residences.existsByAgencyId(id)) {
            throw ApiException.conflict("in_use", "Cette agence gère encore des résidences : confiez-les d’abord à une autre agence");
        }
        agencies.delete(a);
    }

    @Override
    @Transactional(readOnly = true)
    public Optional<AgencyImage> image(UUID agencyId, String kind) {
        return images.findByAgencyIdAndKind(agencyId, kind);
    }

    @Override
    @Transactional(readOnly = true)
    public List<AgencyDocumentDto> documents(UUID agencyId) {
        find(agencyId);
        return documents.summaries(agencyId).stream().map(d -> new AgencyDocumentDto(d.getId(), d.getName(), d.getCategory(), d.getContentType(),
                d.getSizeBytes(), d.getUploadedAt(), d.getUploadedBy())).toList();
    }

    @Override
    public AgencyDocumentDto addDocument(UUID agencyId, String fileName, String category, byte[] data) {
        find(agencyId);
        String cat = category == null ? "OTHER" : category.trim().toUpperCase(Locale.ROOT);
        if (!CATEGORIES.contains(cat)) {
            throw ApiException.badRequest("invalid_category", "Catégorie de document inconnue");
        }
        if (data == null || data.length == 0 || data.length > MAX_DOCUMENT_BYTES) {
            throw ApiException.badRequest("invalid_document", "Document vide ou trop volumineux (5 Mo maximum)");
        }
        String name = fileName(fileName);
        String type = documentType(name, data);
        if (type == null) {
            throw ApiException.badRequest("invalid_document", "Format accepté : PDF, image (JPEG, PNG, WebP), Word ou Excel");
        }
        if (documents.summaries(agencyId).size() >= MAX_DOCUMENTS) {
            throw ApiException.conflict("too_many_documents", "Dossier complet (" + MAX_DOCUMENTS + " documents) : supprimez d’anciennes pièces");
        }
        AgencyDocument d = new AgencyDocument();
        d.setAgencyId(agencyId);
        d.setName(name);
        d.setCategory(cat);
        d.setContentType(type);
        d.setSizeBytes(data.length);
        d.setData(data);
        d.setUploadedAt(Instant.now());
        d.setUploadedBy(CurrentUser.get().fullName());
        documents.save(d);
        return new AgencyDocumentDto(d.getId(), d.getName(), d.getCategory(), d.getContentType(), d.getSizeBytes(), d.getUploadedAt(), d.getUploadedBy());
    }

    @Override
    @Transactional(readOnly = true)
    public AgencyDocument document(UUID agencyId, UUID documentId) {
        AgencyDocument d = documents.findByIdAndAgencyId(documentId, agencyId).orElseThrow(() -> ApiException.notFound("Document"));
        d.getData(); // chargé dans la transaction
        return d;
    }

    @Override
    public void deleteDocument(UUID agencyId, UUID documentId) {
        documents.delete(documents.findByIdAndAgencyId(documentId, agencyId).orElseThrow(() -> ApiException.notFound("Document")));
    }

    // ------------------------------------------------------------------ fiche

    private Agency find(UUID id) {
        return agencies.findById(id).orElseThrow(() -> ApiException.notFound("Agence"));
    }

    private void apply(Agency a, AgencyRequest r) {
        String name = r.name().trim();
        agencies.findByNameIgnoreCase(name).filter(other -> !other.getId().equals(a.getId())).ifPresent(other -> {
            throw ApiException.conflict("duplicate", "Une agence porte déjà ce nom");
        });
        a.setName(name);
        String problem = applyProfile(a, r);
        if (problem != null) {
            throw ApiException.badRequest("invalid_contract_dates", problem);
        }
    }

    /**
     * Recopie la fiche (hors nom et images) ; partagé avec l’import Excel. Retourne un message
     * d’erreur si le contrat se termine avant de commencer.
     */
    static String applyProfile(Agency a, AgencyRequest r) {
        if (r.contractStart() != null && r.contractEnd() != null && r.contractEnd().isBefore(r.contractStart())) {
            return "La fin du contrat précède son début";
        }
        a.setCity(blank(r.city()) == null ? "" : r.city().trim());
        a.setPhone(blank(r.phone()));
        a.setEmail(lower(r.email()));
        a.setAddress(blank(r.address()));
        a.setWebsite(blank(r.website()));
        a.setLegalName(blank(r.legalName()));
        a.setLegalForm(blank(r.legalForm()));
        a.setRcNumber(blank(r.rcNumber()));
        a.setNif(blank(r.nif()));
        a.setNis(blank(r.nis()));
        a.setTaxArticle(blank(r.taxArticle()));
        a.setLegalRepName(blank(r.legalRepName()));
        a.setLegalRepTitle(blank(r.legalRepTitle()));
        a.setContactName(blank(r.contactName()));
        a.setContactPhone(blank(r.contactPhone()));
        a.setContactEmail(lower(r.contactEmail()));
        a.setContractNumber(blank(r.contractNumber()));
        a.setContractPlan(blank(r.contractPlan()));
        a.setContractStart(r.contractStart());
        a.setContractEnd(r.contractEnd());
        a.setContractAutoRenew(Boolean.TRUE.equals(r.contractAutoRenew()));
        a.setMonthlyFee(r.monthlyFee());
        a.setBillingEmail(lower(r.billingEmail()));
        a.setNotes(blank(r.notes()));
        return null;
    }

    /** Fiche actuelle sous forme de requête (pour l’import : les cellules vides ne changent rien). */
    static AgencyRequest toRequest(Agency a) {
        return new AgencyRequest(a.getName(), a.getCity(), a.getPhone(), a.getEmail(), a.getAddress(), a.getWebsite(), a.getLegalName(), a.getLegalForm(),
                a.getRcNumber(), a.getNif(), a.getNis(), a.getTaxArticle(), a.getLegalRepName(), a.getLegalRepTitle(), a.getContactName(), a.getContactPhone(),
                a.getContactEmail(), a.getContractNumber(), a.getContractPlan(), a.getContractStart(), a.getContractEnd(), a.isContractAutoRenew(),
                a.getMonthlyFee(), a.getBillingEmail(), a.getNotes(), null, null, null, null);
    }

    private void applyImages(Agency a, AgencyRequest r) {
        image(a, AgencyImage.LOGO, r.logoData(), Boolean.TRUE.equals(r.removeLogo()));
        image(a, AgencyImage.COVER, r.coverData(), Boolean.TRUE.equals(r.removeCover()));
    }

    private void image(Agency a, String kind, String dataUrl, boolean remove) {
        Long version = null;
        if (dataUrl != null && !dataUrl.isBlank()) {
            PhotoService.ValidatedPhoto p = photos.validate(dataUrl);
            AgencyImage img = images.findByAgencyIdAndKind(a.getId(), kind).orElseGet(AgencyImage::new);
            img.setAgencyId(a.getId());
            img.setKind(kind);
            img.setContentType(p.contentType());
            img.setData(p.bytes());
            img.setUpdatedAt(Instant.now());
            images.save(img);
            version = Instant.now().toEpochMilli();
        } else if (remove) {
            images.deleteByAgencyIdAndKind(a.getId(), kind);
        } else {
            return;
        }
        if (AgencyImage.LOGO.equals(kind)) a.setLogoVersion(version); else a.setCoverVersion(version);
    }

    private AgencyDto one(UUID id) {
        agencies.flush();
        return get(id);
    }

    // ------------------------------------------------------------------ documents

    /** Nom de fichier sans chemin ni caractères de contrôle. */
    private static String fileName(String raw) {
        String n = raw == null ? "" : raw.replace('\\', '/');
        n = n.substring(n.lastIndexOf('/') + 1).replaceAll("[\\p{Cntrl}\"<>|*?:]", "").trim();
        if (n.isEmpty()) n = "document";
        return n.length() > 200 ? n.substring(n.length() - 200) : n;
    }

    /** Type réel d’après la signature binaire (et l’extension pour Word / Excel). */
    private static String documentType(String name, byte[] b) {
        String ext = name.contains(".") ? name.substring(name.lastIndexOf('.') + 1).toLowerCase(Locale.ROOT) : "";
        if (starts(b, '%', 'P', 'D', 'F', '-')) return "application/pdf";
        if (b.length > 3 && (b[0] & 0xFF) == 0xFF && (b[1] & 0xFF) == 0xD8 && (b[2] & 0xFF) == 0xFF) return "image/jpeg";
        if (b.length > 8 && (b[0] & 0xFF) == 0x89 && starts(Arrays.copyOfRange(b, 1, 4), 'P', 'N', 'G')) return "image/png";
        if (b.length > 12 && starts(b, 'R', 'I', 'F', 'F') && b[8] == 'W' && b[9] == 'E' && b[10] == 'B' && b[11] == 'P') return "image/webp";
        if (starts(b, 'P', 'K', 3, 4)) {
            if (ext.equals("docx")) return "application/vnd.openxmlformats-officedocument.wordprocessingml.document";
            if (ext.equals("xlsx")) return "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet";
        }
        return null;
    }

    private static boolean starts(byte[] b, int... sig) {
        if (b.length < sig.length) return false;
        for (int i = 0; i < sig.length; i++) {
            if (b[i] != (byte) sig[i]) return false;
        }
        return true;
    }

    static String blank(String s) {
        return s == null || s.isBlank() ? null : s.trim();
    }

    private static String lower(String s) {
        String b = blank(s);
        return b == null ? null : b.toLowerCase(Locale.ROOT);
    }

    private static Map<UUID, Long> toMap(List<Object[]> rows) {
        Map<UUID, Long> m = new HashMap<>();
        rows.forEach(r -> m.put((UUID) r[0], (Long) r[1]));
        return m;
    }
}
