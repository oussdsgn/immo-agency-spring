package com.immoagency.dto.admin;

import java.util.List;

/**
 * Résultat d’un import Excel. applied=false : aperçu (dryRun) ou erreurs, rien n’a été enregistré.
 * Chaque erreur indique la feuille et la ligne (numérotation Excel) concernées.
 */
public record ImportReportDto(boolean applied, List<SheetSummary> sheets, List<ImportError> errors) {

    /** created : nouvelles lignes ; updated : lignes déjà présentes, complétées ou mises à jour. */
    public record SheetSummary(String sheet, int created, int updated) {}

    public record ImportError(String sheet, int row, String message) {}
}
