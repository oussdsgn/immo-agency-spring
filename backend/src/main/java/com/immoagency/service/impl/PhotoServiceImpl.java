package com.immoagency.service.impl;

import com.immoagency.dto.resident.PhotoUpload;
import com.immoagency.entity.Report;
import com.immoagency.entity.ReportMessage;
import com.immoagency.entity.ReportPhoto;
import com.immoagency.entity.User;
import com.immoagency.entity.enums.AuthorKind;
import com.immoagency.exception.ApiException;
import com.immoagency.service.PhotoService;
import java.time.Instant;
import java.util.Base64;
import java.util.List;
import java.util.regex.Matcher;
import java.util.regex.Pattern;
import org.springframework.stereotype.Service;

@Service
public class PhotoServiceImpl implements PhotoService {

    private static final Pattern DATA_URL = Pattern.compile("^data:(image/(?:jpeg|png|webp));base64,([A-Za-z0-9+/=\\r\\n]+)$");
    static final int MAX_BYTES = 2 * 1024 * 1024;

    @Override
    public void attach(Report report, ReportMessage message, List<PhotoUpload> photos, User by, AuthorKind kind) {
        if (photos == null) {
            return;
        }
        for (PhotoUpload upload : photos) {
            ValidatedPhoto photo = validate(upload.dataUrl());
            ReportPhoto p = new ReportPhoto();
            p.setReport(report);
            p.setMessage(message);
            p.setName(cleanName(upload.name()));
            p.setContentType(photo.contentType());
            p.setSizeBytes(photo.bytes().length);
            p.setData(photo.bytes());
            p.setAddedKind(kind);
            p.setAddedBy(by);
            p.setAt(Instant.now());
            report.getPhotos().add(p);
        }
    }

    @Override
    public ValidatedPhoto validate(String dataUrl) {
        {
            Matcher m = DATA_URL.matcher(dataUrl == null ? "" : dataUrl);
            if (!m.matches()) {
                throw ApiException.badRequest("invalid_photo", "Format de photo non accepté (JPEG, PNG ou WebP)");
            }
            byte[] bytes;
            try {
                bytes = Base64.getMimeDecoder().decode(m.group(2));
            } catch (IllegalArgumentException e) {
                throw ApiException.badRequest("invalid_photo", "Photo illisible");
            }
            if (bytes.length == 0 || bytes.length > MAX_BYTES) {
                throw ApiException.badRequest("invalid_photo", "Photo trop lourde (2 Mo maximum)");
            }
            String type = m.group(1);
            // Le type annoncé doit correspondre au contenu réel (signature binaire du fichier).
            if (!matchesSignature(type, bytes)) {
                throw ApiException.badRequest("invalid_photo", "Le contenu ne correspond pas à une image");
            }
            return new ValidatedPhoto(type, bytes);
        }
    }

    static boolean matchesSignature(String type, byte[] b) {
        return switch (type) {
            case "image/jpeg" -> b.length > 3 && (b[0] & 0xFF) == 0xFF && (b[1] & 0xFF) == 0xD8 && (b[2] & 0xFF) == 0xFF;
            case "image/png" -> b.length > 8 && (b[0] & 0xFF) == 0x89 && b[1] == 'P' && b[2] == 'N' && b[3] == 'G';
            case "image/webp" -> b.length > 12 && b[0] == 'R' && b[1] == 'I' && b[2] == 'F' && b[3] == 'F'
                    && b[8] == 'W' && b[9] == 'E' && b[10] == 'B' && b[11] == 'P';
            default -> false;
        };
    }

    private static String cleanName(String name) {
        String n = name == null ? "" : name.replaceAll("[\\\\/\\p{Cntrl}]", "").trim();
        if (n.isEmpty()) {
            n = "photo.jpg";
        }
        return n.length() > 200 ? n.substring(0, 200) : n;
    }
}
