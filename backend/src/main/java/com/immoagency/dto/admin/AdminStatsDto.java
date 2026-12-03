package com.immoagency.dto.admin;

import com.immoagency.entity.enums.ReportStatus;
import com.immoagency.entity.enums.Role;
import java.util.Map;

/** Chiffres clés du tableau de bord administrateur. */
public record AdminStatsDto(Map<Role, Long> accounts, long agencies, long residences, long buildings, long units, long occupiedUnits,
                            Map<ReportStatus, Long> reports, long activeTechnicians, long publishedListings, long openLeads) {}
