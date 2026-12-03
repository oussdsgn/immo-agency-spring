package com.immoagency.service.impl;

import com.immoagency.dto.admin.AgencyRequest;
import com.immoagency.dto.admin.ImportReportDto;
import com.immoagency.dto.admin.ImportReportDto.ImportError;
import com.immoagency.dto.admin.ImportReportDto.SheetSummary;
import com.immoagency.entity.*;
import com.immoagency.entity.enums.Occupancy;
import com.immoagency.entity.enums.Role;
import com.immoagency.exception.ApiException;
import com.immoagency.repository.*;
import com.immoagency.security.AccessCodeGenerator;
import com.immoagency.service.SpreadsheetService;
import java.io.ByteArrayOutputStream;
import java.io.IOException;
import java.io.InputStream;
import java.math.BigDecimal;
import java.text.Normalizer;
import java.time.Instant;
import java.util.*;
import java.util.function.Function;
import java.util.regex.Pattern;
import java.util.stream.Collectors;
import org.apache.poi.ss.usermodel.*;
import org.apache.poi.ss.util.CellRangeAddress;
import org.apache.poi.xssf.usermodel.XSSFWorkbook;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.transaction.interceptor.TransactionAspectSupport;

/**
 * Classeur Excel de l’administration : feuilles « Agences », « Résidences », « Logements » et
 * « Résidents ». L’export sert aussi de modèle d’import.
 *
 * <p>Import : les lignes sont rapprochées par nom (agence, résidence, bâtiment, logement) et par
 * e-mail (résident) ; une ligne connue est complétée, une ligne nouvelle est créée. Une cellule vide
 * ne modifie rien. Réimporter le même fichier ne crée donc aucun doublon. Tout ou rien : à la
 * moindre erreur, la transaction est annulée et les erreurs sont listées par feuille et par ligne.
 *
 * <p>Un résident importé reçoit un compte sans mot de passe, rattaché à son logement ; il l’active
 * en s’inscrivant avec le même e-mail et le code de son logement.
 */
@Service
public class SpreadsheetServiceImpl implements SpreadsheetService {

    static final String AGENCIES = "Agences";
    static final String RESIDENCES = "Résidences";
    static final String UNITS = "Logements";
    static final String RESIDENTS = "Résidents";
    private static final int MAX_ROWS = 5000;
    private static final Pattern PHONE = Pattern.compile("^[+0-9 ().-]{4,30}$");
    private static final Pattern EMAIL = Pattern.compile("^[^@\\s]{1,64}@[^@\\s]+\\.[^@\\s]{2,}$");

    private static final Map<String, String> STYLES = Map.of("immeuble", "block", "block", "block", "tour", "tower", "tower", "tower",
            "enterrasses", "terrace", "terrasses", "terrace", "terrace", "terrace", "villa", "villa");
    private static final Map<String, String> STYLE_LABELS = Map.of("block", "Immeuble", "tower", "Tour", "terrace", "En terrasses", "villa", "Villa");
    private static final Map<String, String> AMENITY_LABELS = new LinkedHashMap<>();
    static {
        AMENITY_LABELS.put("elevator", "Ascenseur");
        AMENITY_LABELS.put("parking", "Parking");
        AMENITY_LABELS.put("concierge", "Gardiennage");
        AMENITY_LABELS.put("garden", "Jardin");
        AMENITY_LABELS.put("pool", "Piscine");
        AMENITY_LABELS.put("security", "Sécurité 24h/24");
    }

    private final jakarta.validation.Validator validator;
    private final AgencyRepository agencies;
    private final ResidenceRepository residences;
    private final BuildingRepository buildings;
    private final UnitRepository units;
    private final MembershipRepository memberships;
    private final UserRepository users;
    private final AccessCodeGenerator codes;

    public SpreadsheetServiceImpl(AgencyRepository agencies, ResidenceRepository residences, BuildingRepository buildings, UnitRepository units,
            MembershipRepository memberships, UserRepository users, AccessCodeGenerator codes, jakarta.validation.Validator validator) {
        this.validator = validator;
        this.agencies = agencies;
        this.residences = residences;
        this.buildings = buildings;
        this.units = units;
        this.memberships = memberships;
        this.users = users;
        this.codes = codes;
    }

    // ------------------------------------------------------------------ export

    @Override
    @Transactional(readOnly = true)
    public byte[] export() {
        try (XSSFWorkbook wb = new XSSFWorkbook(); ByteArrayOutputStream out = new ByteArrayOutputStream()) {
            CellStyle header = headerStyle(wb);
            guide(wb);

            List<List<Object>> rows = new ArrayList<>();
            for (Agency a : agencies.findAllByOrderByNameAsc()) {
                List<Object> row = new ArrayList<>();
                row.add(a.getName());
                row.add(a.getCity());
                for (Object v : new Object[] {a.getPhone(), a.getEmail(), a.getAddress(), a.getWebsite(), a.getLegalName(), a.getLegalForm(),
                        a.getRcNumber(), a.getNif(), a.getNis(), a.getTaxArticle(), a.getLegalRepName(), a.getLegalRepTitle(), a.getContactName(),
                        a.getContactPhone(), a.getContactEmail(), a.getContractNumber(), a.getContractPlan(), date(a.getContractStart()),
                        date(a.getContractEnd()), a.isContractAutoRenew() ? "Oui" : "Non", a.getMonthlyFee(), a.getBillingEmail(), a.getNotes()}) {
                    row.add(nz(v));
                }
                row.add(a.isActive() ? "Active" : "Suspendue");
                rows.add(row);
            }
            sheet(wb, header, AGENCIES, AGENCY_HEADERS, rows);

            rows = new ArrayList<>();
            List<Residence> allResidences = residences.findAllByOrderByNameAsc();
            for (Residence r : allResidences) {
                rows.add(List.of(r.getAgency().getName(), r.getName(), nz(r.getAddress()), nz(r.getCity()), STYLE_LABELS.getOrDefault(r.getStyle(), "Immeuble"),
                        r.getFloors(), nz(r.getManagerName()), nz(r.getPhone()), nz(r.getEmail()), nz(r.getEmergencyPhone()), nz(r.getGuardPhone()),
                        r.getAmenities().stream().sorted().map(k -> AMENITY_LABELS.getOrDefault(k, k)).collect(Collectors.joining(", "))));
            }
            sheet(wb, header, RESIDENCES, List.of("Agence", "Nom", "Adresse", "Ville", "Type", "Étages", "Gestionnaire", "Téléphone", "E-mail",
                    "Astreinte", "Gardien", "Équipements"), rows);

            rows = new ArrayList<>();
            List<Unit> allUnits = units.findAll().stream()
                    .sorted(Comparator.comparing((Unit u) -> u.getBuilding().getResidence().getName(), String.CASE_INSENSITIVE_ORDER)
                            .thenComparing(u -> u.getBuilding().getName(), String.CASE_INSENSITIVE_ORDER)
                            .thenComparing(Unit::getNumber, String.CASE_INSENSITIVE_ORDER))
                    .toList();
            for (Unit u : allUnits) {
                rows.add(List.of(u.getBuilding().getResidence().getName(), u.getBuilding().getName(), u.getNumber(), nz(u.getFloor()),
                        u.getAreaSqm() == null ? "" : u.getAreaSqm(), nz(u.getRooms()), u.getAccessCode()));
            }
            sheet(wb, header, UNITS, List.of("Résidence", "Bâtiment", "Logement", "Étage", "Surface (m²)", "Pièces", "Code d’accès"), rows);

            rows = new ArrayList<>();
            Set<UUID> withUnit = new HashSet<>();
            List<User> residents = users.findAllByOrderByCreatedAtDesc().stream().filter(u -> u.getRole() == Role.RESIDENT)
                    .sorted(Comparator.comparing(User::getFullName, String.CASE_INSENSITIVE_ORDER)).toList();
            for (User u : residents) {
                for (Membership m : memberships.findForUser(u.getId())) {
                    withUnit.add(u.getId());
                    Unit unit = m.getUnit();
                    rows.add(List.of(u.getFullName(), u.getEmail(), nz(u.getPhone()), unit.getBuilding().getResidence().getName(),
                            unit.getBuilding().getName(), unit.getNumber(), m.getOccupancy() == Occupancy.TENANT ? "Locataire" : "Propriétaire",
                            u.getPasswordHash() == null ? "Invitation en attente" : "Actif"));
                }
                if (!withUnit.contains(u.getId())) {
                    rows.add(List.of(u.getFullName(), u.getEmail(), nz(u.getPhone()), "", "", "", "",
                            u.getPasswordHash() == null ? "Invitation en attente" : "Actif"));
                }
            }
            sheet(wb, header, RESIDENTS, List.of("Nom complet", "E-mail", "Téléphone", "Résidence", "Bâtiment", "Logement", "Statut", "Compte"), rows);

            wb.write(out);
            return out.toByteArray();
        } catch (IOException e) {
            throw new IllegalStateException("Export Excel impossible", e);
        }
    }

    private static void guide(XSSFWorkbook wb) {
        Sheet s = wb.createSheet("Mode d’emploi");
        String[] lines = {
                "IMMO Agency — import / export",
                "",
                "Ce classeur contient toutes les données ; il sert aussi de modèle d’import (Administration → Import / export).",
                "Agences : Nom obligatoire. Fiche client complète : identité légale (raison sociale, RC, NIF, NIS…), interlocuteur et contrat "
                        + "(dates au format jj/mm/aaaa, Reconduction tacite : Oui ou Non, Mensualité en dinars).",
                "Résidences : Agence et Nom obligatoires. Type : Immeuble, Tour, En terrasses ou Villa. Équipements séparés par des virgules "
                        + "(Ascenseur, Parking, Gardiennage, Jardin, Piscine, Sécurité 24h/24).",
                "Logements : Résidence, Bâtiment et Logement obligatoires. Un bâtiment inconnu est créé. Le code d’accès est attribué automatiquement.",
                "Résidents : Nom complet et E-mail obligatoires ; Résidence + Bâtiment + Logement pour le rattacher à un logement ; Statut : Propriétaire ou Locataire.",
                "Un résident importé active son compte en s’inscrivant dans l’application avec le même e-mail et le code de son logement.",
                "",
                "Les lignes déjà présentes (même nom, même e-mail) sont complétées, jamais dupliquées. Une cellule vide ne modifie rien.",
                "Les colonnes « Statut » des agences, « Code d’accès » et « Compte » sont informatives : elles ne sont pas importées.",
                "L’import est tout ou rien : à la moindre erreur, rien n’est enregistré et chaque erreur est indiquée avec sa feuille et sa ligne.",
        };
        for (int i = 0; i < lines.length; i++) {
            s.createRow(i).createCell(0).setCellValue(lines[i]);
        }
        s.setColumnWidth(0, 140 * 256);
    }

    private static CellStyle headerStyle(Workbook wb) {
        CellStyle st = wb.createCellStyle();
        Font f = wb.createFont();
        f.setBold(true);
        f.setColor(IndexedColors.WHITE.getIndex());
        st.setFont(f);
        st.setFillForegroundColor(IndexedColors.DARK_TEAL.getIndex());
        st.setFillPattern(FillPatternType.SOLID_FOREGROUND);
        return st;
    }

    private static void sheet(Workbook wb, CellStyle header, String name, List<String> headers, List<List<Object>> rows) {
        Sheet s = wb.createSheet(name);
        int[] width = new int[headers.size()];
        Row h = s.createRow(0);
        for (int c = 0; c < headers.size(); c++) {
            Cell cell = h.createCell(c);
            cell.setCellValue(headers.get(c));
            cell.setCellStyle(header);
            width[c] = headers.get(c).length();
        }
        for (int r = 0; r < rows.size(); r++) {
            Row row = s.createRow(r + 1);
            List<Object> values = rows.get(r);
            for (int c = 0; c < values.size(); c++) {
                Object v = values.get(c);
                Cell cell = row.createCell(c);
                // Valeurs écrites comme texte ou nombre, jamais comme formule.
                if (v instanceof Number n) {
                    cell.setCellValue(n.doubleValue());
                } else {
                    cell.setCellValue(String.valueOf(v));
                }
                width[c] = Math.max(width[c], String.valueOf(v).length());
            }
        }
        for (int c = 0; c < width.length; c++) {
            s.setColumnWidth(c, Math.min(60, width[c] + 3) * 256);
        }
        s.createFreezePane(0, 1);
        if (!rows.isEmpty()) {
            s.setAutoFilter(new CellRangeAddress(0, rows.size(), 0, headers.size() - 1));
        }
    }

    /** En-têtes de la feuille « Agences » (la dernière, « Statut », n’est pas importée). */
    static final List<String> AGENCY_HEADERS = List.of("Nom", "Ville", "Téléphone", "E-mail", "Adresse", "Site web", "Raison sociale",
            "Forme juridique", "RC", "NIF", "NIS", "Article d’imposition", "Représentant légal", "Qualité du représentant", "Interlocuteur",
            "Téléphone interlocuteur", "E-mail interlocuteur", "N° de contrat", "Formule", "Début du contrat", "Fin du contrat",
            "Reconduction tacite", "Mensualité (DA)", "E-mail de facturation", "Notes", "Statut");

    private static final java.time.format.DateTimeFormatter FR_DATE = java.time.format.DateTimeFormatter.ofPattern("dd/MM/yyyy");

    private static String date(java.time.LocalDate d) {
        return d == null ? "" : FR_DATE.format(d);
    }

    /** Date au format jj/mm/aaaa ou aaaa-mm-jj ; null si illisible. */
    private static java.time.LocalDate parseDate(String s) {
        for (java.time.format.DateTimeFormatter f : List.of(FR_DATE, java.time.format.DateTimeFormatter.ofPattern("d/M/yyyy"),
                java.time.format.DateTimeFormatter.ISO_LOCAL_DATE)) {
            try {
                return java.time.LocalDate.parse(s.trim(), f);
            } catch (java.time.format.DateTimeParseException e) {
                // format suivant
            }
        }
        return null;
    }

    private static Object nz(Object o) {
        return o == null ? "" : o;
    }

    // ------------------------------------------------------------------ import

    /** Une ligne lue : valeurs par colonne normalisée, et son numéro de ligne Excel. */
    private record Line(int row, Map<String, String> values) {
        String get(String column) {
            String v = values.get(column);
            return v == null || v.isBlank() ? null : v.trim();
        }
    }

    /** État d’un import : erreurs et compteurs par feuille. */
    private static final class Run {
        final List<ImportError> errors = new ArrayList<>();
        final Map<String, int[]> counts = new LinkedHashMap<>();

        void error(String sheet, int row, String message) {
            if (errors.size() < 200) {
                errors.add(new ImportError(sheet, row, message));
            }
        }

        void created(String sheet) { counts.computeIfAbsent(sheet, k -> new int[2])[0]++; }
        void updated(String sheet) { counts.computeIfAbsent(sheet, k -> new int[2])[1]++; }
    }

    @Override
    @Transactional
    public ImportReportDto importWorkbook(InputStream in, boolean dryRun) {
        Run run = new Run();
        Workbook wb;
        try {
            wb = WorkbookFactory.create(in);
        } catch (IOException | RuntimeException e) {
            throw ApiException.badRequest("invalid_file", "Fichier illisible : enregistrez-le au format Excel (.xlsx)");
        }
        try (wb) {
            Map<String, Sheet> sheets = new HashMap<>();
            for (Sheet s : wb) {
                sheets.put(key(s.getSheetName()), s);
            }
            boolean any = false;
            Sheet s;
            if ((s = sheets.get(key(AGENCIES))) != null) { any = true; importAgencies(read(s, AGENCIES, List.of("nom"), run), run); }
            if ((s = sheets.get(key(RESIDENCES))) != null) { any = true; importResidences(read(s, RESIDENCES, List.of("agence", "nom"), run), run); }
            if ((s = sheets.get(key(UNITS))) != null) { any = true; importUnits(read(s, UNITS, List.of("residence", "batiment", "logement"), run), run); }
            if ((s = sheets.get(key(RESIDENTS))) != null) { any = true; importResidents(read(s, RESIDENTS, List.of("nomcomplet", "email"), run), run); }
            if (!any) {
                run.error("", 0, "Aucune feuille reconnue : utilisez les feuilles « Agences », « Résidences », « Logements » ou « Résidents » du modèle exporté");
            }
        } catch (IOException e) {
            throw ApiException.badRequest("invalid_file", "Fichier illisible");
        }
        boolean applied = run.errors.isEmpty() && !dryRun;
        if (!applied) {
            TransactionAspectSupport.currentTransactionStatus().setRollbackOnly();
        }
        List<SheetSummary> summary = run.counts.entrySet().stream()
                .map(e -> new SheetSummary(e.getKey(), e.getValue()[0], e.getValue()[1])).toList();
        return new ImportReportDto(applied, summary, run.errors);
    }

    /** Lit une feuille : en-têtes en ligne 1 (ordre libre, accents et casse ignorés), lignes vides ignorées. */
    private static List<Line> read(Sheet sheet, String name, List<String> required, Run run) {
        DataFormatter fmt = new DataFormatter(Locale.FRANCE);
        Row header = sheet.getRow(sheet.getFirstRowNum());
        if (header == null) {
            return List.of();
        }
        Map<Integer, String> columns = new HashMap<>();
        for (Cell c : header) {
            String k = key(fmt.formatCellValue(c));
            if (!k.isEmpty()) {
                columns.put(c.getColumnIndex(), k);
            }
        }
        List<String> missing = required.stream().filter(r -> !columns.containsValue(r)).toList();
        if (!missing.isEmpty()) {
            run.error(name, header.getRowNum() + 1, "Colonne(s) manquante(s) : " + String.join(", ", missing));
            return List.of();
        }
        List<Line> lines = new ArrayList<>();
        for (int r = header.getRowNum() + 1; r <= sheet.getLastRowNum(); r++) {
            Row row = sheet.getRow(r);
            if (row == null) {
                continue;
            }
            Map<String, String> values = new HashMap<>();
            columns.forEach((i, k) -> values.put(k, text(row.getCell(i), fmt)));
            if (values.values().stream().allMatch(v -> v == null || v.isBlank())) {
                continue;
            }
            if (lines.size() >= MAX_ROWS) {
                run.error(name, r + 1, "Plus de " + MAX_ROWS + " lignes : découpez le fichier");
                break;
            }
            lines.add(new Line(r + 1, values));
        }
        return lines;
    }

    /** Texte d’une cellule ; pour une formule, sa dernière valeur calculée (la formule n’est jamais évaluée). */
    private static String text(Cell cell, DataFormatter fmt) {
        if (cell == null) {
            return null;
        }
        if (cell.getCellType() == CellType.FORMULA) {
            return switch (cell.getCachedFormulaResultType()) {
                case NUMERIC -> number(cell.getNumericCellValue());
                case STRING -> cell.getRichStringCellValue().getString();
                case BOOLEAN -> String.valueOf(cell.getBooleanCellValue());
                default -> null;
            };
        }
        if (cell.getCellType() == CellType.NUMERIC) {
            return DateUtil.isCellDateFormatted(cell) ? cell.getLocalDateTimeCellValue().toLocalDate().toString() : number(cell.getNumericCellValue());
        }
        return fmt.formatCellValue(cell);
    }

    private static String number(double d) {
        return d == Math.rint(d) && Math.abs(d) < 1e15 ? String.valueOf((long) d) : BigDecimal.valueOf(d).stripTrailingZeros().toPlainString();
    }

    /** Clé de comparaison : minuscules, sans accents ni ponctuation (« Résidence » → « residence »). */
    static String key(String s) {
        if (s == null) {
            return "";
        }
        String n = Normalizer.normalize(s, Normalizer.Form.NFKD).replaceAll("\\p{M}", "");
        return n.toLowerCase(Locale.ROOT).replaceAll("[^a-z0-9]", "");
    }

    private void importAgencies(List<Line> lines, Run run) {
        Set<String> seen = new HashSet<>();
        for (Line l : lines) {
            String name = l.get("nom");
            if (name == null || name.length() > 120) {
                run.error(AGENCIES, l.row(), name == null ? "Nom manquant" : "Nom trop long (120 caractères maximum)");
                continue;
            }
            if (!seen.add(key(name))) {
                run.error(AGENCIES, l.row(), "Agence « " + name + " » présente deux fois dans la feuille");
                continue;
            }
            Optional<Agency> existing = agencies.findByNameIgnoreCase(name);
            Agency a = existing.orElseGet(() -> {
                Agency n = new Agency();
                n.setName(name);
                n.setCity("");
                n.setCreatedAt(Instant.now());
                return n;
            });
            // Fiche actuelle, complétée par les cellules remplies.
            AgencyRequest cur = AgencyServiceImpl.toRequest(a);
            String start = l.get("debutducontrat"), end = l.get("finducontrat"), renew = l.get("reconductiontacite"), fee = l.get("mensualiteda");
            java.time.LocalDate startDate = start == null ? cur.contractStart() : parseDate(start);
            java.time.LocalDate endDate = end == null ? cur.contractEnd() : parseDate(end);
            if (startDate == null && start != null || endDate == null && end != null) {
                run.error(AGENCIES, l.row(), "Date de contrat invalide (format jj/mm/aaaa) : " + (startDate == null && start != null ? start : end));
                continue;
            }
            Boolean autoRenew = cur.contractAutoRenew();
            if (renew != null) {
                String k = key(renew);
                if (!Set.of("oui", "non", "yes", "no", "true", "false", "1", "0", "o", "n").contains(k)) {
                    run.error(AGENCIES, l.row(), "Reconduction tacite : « Oui » ou « Non »");
                    continue;
                }
                autoRenew = Set.of("oui", "yes", "true", "1", "o").contains(k);
            }
            BigDecimal monthly = cur.monthlyFee();
            if (fee != null) {
                try {
                    monthly = new BigDecimal(fee.replace(',', '.').replaceAll("[\\s\u00A0\u202F]|DA|da", ""));
                } catch (NumberFormatException e) {
                    run.error(AGENCIES, l.row(), "Mensualité invalide : " + fee);
                    continue;
                }
            }
            AgencyRequest r = new AgencyRequest(name, or(l, "ville", cur.city()), or(l, "telephone", cur.phone()), or(l, "email", cur.email()),
                    or(l, "adresse", cur.address()), or(l, "siteweb", cur.website()), or(l, "raisonsociale", cur.legalName()),
                    or(l, "formejuridique", cur.legalForm()), or(l, "rc", cur.rcNumber()), or(l, "nif", cur.nif()), or(l, "nis", cur.nis()),
                    or(l, "articledimposition", cur.taxArticle()), or(l, "representantlegal", cur.legalRepName()),
                    or(l, "qualitedurepresentant", cur.legalRepTitle()), or(l, "interlocuteur", cur.contactName()),
                    or(l, "telephoneinterlocuteur", cur.contactPhone()), or(l, "emailinterlocuteur", cur.contactEmail()),
                    or(l, "ndecontrat", cur.contractNumber()), or(l, "formule", cur.contractPlan()), startDate, endDate, autoRenew, monthly,
                    or(l, "emaildefacturation", cur.billingEmail()), or(l, "notes", cur.notes()), null, null, null, null);
            Set<jakarta.validation.ConstraintViolation<AgencyRequest>> violations = validator.validate(r);
            if (!violations.isEmpty()) {
                jakarta.validation.ConstraintViolation<AgencyRequest> v = violations.iterator().next();
                run.error(AGENCIES, l.row(), FIELD_LABELS.getOrDefault(v.getPropertyPath().toString(), v.getPropertyPath().toString()) + " : "
                        + v.getMessage() + (v.getInvalidValue() == null ? "" : " (« " + v.getInvalidValue() + " »)"));
                continue;
            }
            String problem = AgencyServiceImpl.applyProfile(a, r);
            if (problem != null) {
                run.error(AGENCIES, l.row(), problem);
                continue;
            }
            agencies.save(a);
            if (existing.isPresent()) run.updated(AGENCIES); else run.created(AGENCIES);
        }
        agencies.flush();
    }

    private static final Map<String, String> FIELD_LABELS = Map.ofEntries(Map.entry("city", "Ville"), Map.entry("phone", "Téléphone"),
            Map.entry("email", "E-mail"), Map.entry("address", "Adresse"), Map.entry("website", "Site web"), Map.entry("legalName", "Raison sociale"),
            Map.entry("legalForm", "Forme juridique"), Map.entry("rcNumber", "RC"), Map.entry("nif", "NIF"), Map.entry("nis", "NIS"),
            Map.entry("taxArticle", "Article d’imposition"), Map.entry("legalRepName", "Représentant légal"),
            Map.entry("legalRepTitle", "Qualité du représentant"), Map.entry("contactName", "Interlocuteur"),
            Map.entry("contactPhone", "Téléphone interlocuteur"), Map.entry("contactEmail", "E-mail interlocuteur"),
            Map.entry("contractNumber", "N° de contrat"), Map.entry("contractPlan", "Formule"), Map.entry("monthlyFee", "Mensualité"),
            Map.entry("billingEmail", "E-mail de facturation"), Map.entry("notes", "Notes"));

    private static String or(Line l, String column, String current) {
        String v = l.get(column);
        return v != null ? v : current;
    }

    private void importResidences(List<Line> lines, Run run) {
        Set<String> seen = new HashSet<>();
        for (Line l : lines) {
            String name = l.get("nom");
            String agencyName = l.get("agence");
            if (name == null || name.length() < 2 || name.length() > 120) {
                run.error(RESIDENCES, l.row(), name == null ? "Nom manquant" : "Nom de 2 à 120 caractères");
                continue;
            }
            if (!seen.add(key(name))) {
                run.error(RESIDENCES, l.row(), "Résidence « " + name + " » présente deux fois dans la feuille");
                continue;
            }
            List<Residence> matches = residencesNamed(name);
            if (matches.size() > 1) {
                run.error(RESIDENCES, l.row(), "Plusieurs résidences s’appellent « " + name + " » : renommez-les d’abord");
                continue;
            }
            Agency agency = null;
            if (agencyName != null) {
                agency = agencies.findByNameIgnoreCase(agencyName).orElse(null);
                if (agency == null) {
                    run.error(RESIDENCES, l.row(), "Agence « " + agencyName + " » inconnue : ajoutez-la dans la feuille « Agences »");
                    continue;
                }
            } else if (matches.isEmpty()) {
                run.error(RESIDENCES, l.row(), "Agence manquante pour la nouvelle résidence « " + name + " »");
                continue;
            }
            String style = null;
            if (l.get("type") != null) {
                style = STYLES.get(key(l.get("type")));
                if (style == null) {
                    run.error(RESIDENCES, l.row(), "Type « " + l.get("type") + " » inconnu (Immeuble, Tour, En terrasses ou Villa)");
                    continue;
                }
            }
            Integer floors = null;
            if (l.get("etages") != null) {
                floors = integer(l.get("etages"));
                if (floors == null || floors < 1 || floors > 60) {
                    run.error(RESIDENCES, l.row(), "Étages : nombre entre 1 et 60");
                    continue;
                }
            }
            Set<String> amenities = null;
            if (l.get("equipements") != null) {
                amenities = new HashSet<>();
                String unknown = null;
                for (String part : l.get("equipements").split("[,;]")) {
                    if (part.isBlank()) continue;
                    String k = amenity(part);
                    if (k == null) { unknown = part.trim(); break; }
                    amenities.add(k);
                }
                if (unknown != null) {
                    run.error(RESIDENCES, l.row(), "Équipement « " + unknown + " » inconnu");
                    continue;
                }
            }
            String phone = l.get("telephone"), email = l.get("email"), emergency = l.get("astreinte"), guard = l.get("gardien");
            if (!validPhone(phone) || !validPhone(emergency) || !validPhone(guard) || !validEmail(email)) {
                run.error(RESIDENCES, l.row(), invalid(phone == null || validPhone(phone) ? (emergency == null || validPhone(emergency) ? guard : emergency) : phone, email));
                continue;
            }
            if (tooLong(l, Map.of("adresse", 200, "ville", 80, "gestionnaire", 120))) {
                run.error(RESIDENCES, l.row(), "Texte trop long (adresse 200, ville 80, gestionnaire 120 caractères maximum)");
                continue;
            }
            boolean isNew = matches.isEmpty();
            Residence r = isNew ? new Residence() : matches.getFirst();
            if (isNew) {
                r.setName(name);
                r.setAddress("");
                r.setCity("");
                r.setPalette("sand");
                r.setStyle("block");
                r.setFloors(5);
                r.setCreatedAt(Instant.now());
            }
            if (agency != null) r.setAgency(agency);
            if (l.get("adresse") != null) r.setAddress(l.get("adresse"));
            if (l.get("ville") != null) r.setCity(l.get("ville"));
            if (style != null) r.setStyle(style);
            if (floors != null) r.setFloors(floors);
            if (l.get("gestionnaire") != null) r.setManagerName(l.get("gestionnaire"));
            if (phone != null) r.setPhone(phone);
            if (email != null) r.setEmail(email.toLowerCase(Locale.ROOT));
            if (emergency != null) r.setEmergencyPhone(emergency);
            if (guard != null) r.setGuardPhone(guard);
            if (amenities != null) r.setAmenities(amenities);
            residences.save(r);
            if (isNew) run.created(RESIDENCES); else run.updated(RESIDENCES);
        }
        residences.flush();
    }

    private void importUnits(List<Line> lines, Run run) {
        Set<String> seen = new HashSet<>();
        Map<UUID, Map<String, Building>> buildingCache = new HashMap<>();
        for (Line l : lines) {
            String resName = l.get("residence"), bName = l.get("batiment"), number = l.get("logement");
            if (resName == null || bName == null || number == null) {
                run.error(UNITS, l.row(), "Résidence, Bâtiment et Logement sont obligatoires");
                continue;
            }
            if (bName.length() > 60 || number.length() > 20) {
                run.error(UNITS, l.row(), "Nom de bâtiment (60) ou numéro de logement (20 caractères) trop long");
                continue;
            }
            Residence residence = oneResidence(resName, UNITS, l.row(), run);
            if (residence == null) continue;
            if (!seen.add(residence.getId() + "|" + key(bName) + "|" + number.toUpperCase(Locale.ROOT))) {
                run.error(UNITS, l.row(), "Logement « " + number + " » du bâtiment « " + bName + " » présent deux fois dans la feuille");
                continue;
            }
            Integer floor = null, rooms = null;
            BigDecimal area = null;
            if (l.get("etage") != null && ((floor = integer(l.get("etage"))) == null || floor < -5 || floor > 200)) {
                run.error(UNITS, l.row(), "Étage : nombre entier");
                continue;
            }
            if (l.get("pieces") != null && ((rooms = integer(l.get("pieces"))) == null || rooms < 0 || rooms > 50)) {
                run.error(UNITS, l.row(), "Pièces : nombre entier");
                continue;
            }
            String areaText = Optional.ofNullable(l.get("surfacem2")).orElse(l.get("surface"));
            if (areaText != null) {
                try {
                    area = new BigDecimal(areaText.replace(',', '.').replace(" ", ""));
                    if (area.signum() <= 0 || area.compareTo(BigDecimal.valueOf(100000)) > 0) throw new NumberFormatException();
                } catch (NumberFormatException e) {
                    run.error(UNITS, l.row(), "Surface : nombre positif (m²)");
                    continue;
                }
            }
            Map<String, Building> byName = buildingCache.computeIfAbsent(residence.getId(), id -> buildings.findByResidenceIdOrderByNameAsc(id).stream()
                    .collect(Collectors.toMap(b -> key(b.getName()), Function.identity(), (a, b) -> a, HashMap::new)));
            Building b = byName.get(key(bName));
            if (b == null) {
                b = new Building();
                b.setResidence(residence);
                b.setName(bName);
                buildings.save(b);
                byName.put(key(bName), b);
            }
            UUID buildingId = b.getId();
            Unit u = b.getId() == null ? null : units.findByBuildingId(buildingId).stream()
                    .filter(x -> x.getNumber().equalsIgnoreCase(number)).findFirst().orElse(null);
            boolean isNew = u == null;
            if (isNew) {
                u = new Unit();
                u.setBuilding(b);
                u.setNumber(number);
                u.setAccessCode(freeCode());
                u.setCreatedAt(Instant.now());
            }
            if (floor != null) u.setFloor(floor);
            if (rooms != null) u.setRooms(rooms);
            if (area != null) u.setAreaSqm(area);
            units.save(u);
            if (isNew) run.created(UNITS); else run.updated(UNITS);
        }
        units.flush();
    }

    private void importResidents(List<Line> lines, Run run) {
        Set<String> seen = new HashSet<>();
        for (Line l : lines) {
            String name = l.get("nomcomplet"), email = l.get("email");
            if (name == null || email == null) {
                run.error(RESIDENTS, l.row(), "Nom complet et E-mail sont obligatoires");
                continue;
            }
            email = email.toLowerCase(Locale.ROOT);
            if (!validEmail(email) || name.length() < 2 || name.length() > 120) {
                run.error(RESIDENTS, l.row(), !validEmail(email) ? "E-mail invalide : " + email : "Nom de 2 à 120 caractères");
                continue;
            }
            String phone = l.get("telephone");
            if (!validPhone(phone)) {
                run.error(RESIDENTS, l.row(), "Téléphone invalide : " + phone);
                continue;
            }
            Occupancy occupancy = null;
            if (l.get("statut") != null) {
                String st = key(l.get("statut"));
                occupancy = st.startsWith("loc") || st.equals("tenant") ? Occupancy.TENANT
                        : st.startsWith("prop") || st.equals("owner") ? Occupancy.OWNER : null;
                if (occupancy == null) {
                    run.error(RESIDENTS, l.row(), "Statut « " + l.get("statut") + " » inconnu (Propriétaire ou Locataire)");
                    continue;
                }
            }
            String resName = l.get("residence"), bName = l.get("batiment"), number = l.get("logement");
            Unit unit = null;
            if (resName != null || bName != null || number != null) {
                if (resName == null || bName == null || number == null) {
                    run.error(RESIDENTS, l.row(), "Pour rattacher un logement, renseignez Résidence, Bâtiment et Logement");
                    continue;
                }
                Residence residence = oneResidence(resName, RESIDENTS, l.row(), run);
                if (residence == null) continue;
                unit = units.findByResidence(residence.getId()).stream()
                        .filter(u -> key(u.getBuilding().getName()).equals(key(bName)) && u.getNumber().equalsIgnoreCase(number))
                        .findFirst().orElse(null);
                if (unit == null) {
                    run.error(RESIDENTS, l.row(), "Logement « " + number + " », bâtiment « " + bName + " » introuvable dans « " + residence.getName()
                            + " » : ajoutez-le dans la feuille « Logements »");
                    continue;
                }
            }
            if (!seen.add(email + "|" + (unit == null ? "" : unit.getId()))) {
                run.error(RESIDENTS, l.row(), "Ligne en double pour " + email);
                continue;
            }
            User user = users.findByEmailIgnoreCase(email).orElse(null);
            if (user != null && user.getRole() != Role.RESIDENT) {
                run.error(RESIDENTS, l.row(), email + " est déjà utilisé par un compte de l’équipe");
                continue;
            }
            boolean isNew = user == null;
            if (isNew) {
                user = new User();
                user.setEmail(email);
                user.setRole(Role.RESIDENT);
                user.setPrefReportUpdates(true);
                user.setPrefInfoRequests(true);
                user.setPrefAnnouncements(true);
                user.setPrefListings(false);
                user.setCreatedAt(Instant.now());
            }
            // Le profil d’un résident qui a déjà activé son compte reste le sien.
            if (isNew || user.getPasswordHash() == null) {
                user.setFullName(name);
                if (phone != null) user.setPhone(phone);
            }
            users.save(user);
            if (unit != null) {
                Membership m = memberships.findByUserIdAndUnitId(user.getId(), unit.getId()).orElse(null);
                if (m == null) {
                    m = new Membership();
                    m.setUser(user);
                    m.setUnit(unit);
                    m.setOccupancy(occupancy == null ? Occupancy.OWNER : occupancy);
                    m.setCreatedAt(Instant.now());
                    memberships.save(m);
                } else if (occupancy != null) {
                    m.setOccupancy(occupancy);
                }
            }
            if (isNew) run.created(RESIDENTS); else run.updated(RESIDENTS);
        }
        users.flush();
    }

    // ------------------------------------------------------------------ outils

    private List<Residence> residencesNamed(String name) {
        String k = key(name);
        return residences.findAllByOrderByNameAsc().stream().filter(r -> key(r.getName()).equals(k)).toList();
    }

    private Residence oneResidence(String name, String sheet, int row, Run run) {
        List<Residence> found = residencesNamed(name);
        if (found.isEmpty()) {
            run.error(sheet, row, "Résidence « " + name + " » inconnue : ajoutez-la dans la feuille « Résidences »");
            return null;
        }
        if (found.size() > 1) {
            run.error(sheet, row, "Plusieurs résidences s’appellent « " + name + " »");
            return null;
        }
        return found.getFirst();
    }

    private static String amenity(String label) {
        String k = key(label);
        for (Map.Entry<String, String> e : AMENITY_LABELS.entrySet()) {
            if (key(e.getKey()).equals(k) || key(e.getValue()).equals(k) || (k.length() >= 4 && key(e.getValue()).startsWith(k))) {
                return e.getKey();
            }
        }
        return null;
    }

    private static Integer integer(String s) {
        try {
            BigDecimal d = new BigDecimal(s.replace(',', '.').replace(" ", ""));
            return d.stripTrailingZeros().scale() <= 0 ? d.intValueExact() : null;
        } catch (NumberFormatException | ArithmeticException e) {
            return null;
        }
    }

    private static boolean tooLong(Line l, Map<String, Integer> limits) {
        return limits.entrySet().stream().anyMatch(e -> l.get(e.getKey()) != null && l.get(e.getKey()).length() > e.getValue());
    }

    private static boolean validPhone(String phone) {
        return phone == null || PHONE.matcher(phone).matches();
    }

    private static boolean validEmail(String email) {
        return email == null || (email.length() <= 254 && EMAIL.matcher(email).matches());
    }

    private static String invalid(String phone, String email) {
        return !validEmail(email) ? "E-mail invalide : " + email : !validPhone(phone) ? "Téléphone invalide : " + phone : "Valeur invalide";
    }

    private String freeCode() {
        for (int i = 0; i < 10; i++) {
            String code = codes.next();
            if (!units.existsByAccessCode(code)) {
                return code;
            }
        }
        throw new IllegalStateException("Aucun code d’accès libre");
    }
}
