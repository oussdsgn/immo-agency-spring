package com.immoagency.service;

import com.immoagency.dto.resident.PhotoUpload;
import com.immoagency.entity.Report;
import com.immoagency.entity.ReportMessage;
import com.immoagency.entity.User;
import com.immoagency.entity.enums.AuthorKind;
import java.util.List;

/** Vérifie et attache les photos (type réel contrôlé par signature binaire, taille limitée). */
public interface PhotoService {
    void attach(Report report, ReportMessage message, List<PhotoUpload> photos, User by, AuthorKind kind);
}
