package com.immoagency.service;

import com.immoagency.dto.admin.ImportReportDto;
import java.io.InputStream;

/** Export et import Excel (.xlsx) des agences, résidences, logements et résidents. */
public interface SpreadsheetService {

    byte[] export();

    /** Tout ou rien : la moindre erreur annule l’import. dryRun : simulation, rien n’est enregistré. */
    ImportReportDto importWorkbook(InputStream in, boolean dryRun);
}
