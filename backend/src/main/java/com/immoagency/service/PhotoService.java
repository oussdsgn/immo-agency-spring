package com.immoagency.service;

import com.immoagency.dto.resident.PhotoUpload;
import com.immoagency.entity.Report;
import com.immoagency.entity.ReportMessage;
import com.immoagency.entity.User;
import com.immoagency.entity.enums.AuthorKind;
import java.util.List;

/** Vérifie et attache les photos (type réel contrôlé par signature binaire, taille limitée). */
public interface PhotoService {
    /** Photo vérifiée : type réel et contenu décodé. */
    record ValidatedPhoto(String contentType, byte[] bytes) {}

    /** Décode et vérifie une image envoyée en data URL ; 400 invalid_photo sinon. */
    ValidatedPhoto validate(String dataUrl);

    void attach(Report report, ReportMessage message, List<PhotoUpload> photos, User by, AuthorKind kind);
}
