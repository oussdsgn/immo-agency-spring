package com.immoagency.entity;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import org.hibernate.annotations.JdbcTypeCode;
import org.hibernate.type.SqlTypes;
import java.time.Instant;
import java.util.UUID;

/** Photo importée pour une résidence (une seule par résidence). */
@Entity
@Table(name = "residence_photos")
public class ResidencePhoto {

    @Id
    @Column(name = "residence_id")
    private UUID residenceId;

    @Column(name = "content_type", nullable = false, length = 20)
    private String contentType;

    @JdbcTypeCode(SqlTypes.VARBINARY)
    @Column(nullable = false)
    private byte[] data;

    @Column(name = "updated_at", nullable = false)
    private Instant updatedAt;

    public UUID getResidenceId() { return residenceId; }
    public void setResidenceId(UUID residenceId) { this.residenceId = residenceId; }
    public String getContentType() { return contentType; }
    public void setContentType(String contentType) { this.contentType = contentType; }
    public byte[] getData() { return data; }
    public void setData(byte[] data) { this.data = data; }
    public Instant getUpdatedAt() { return updatedAt; }
    public void setUpdatedAt(Instant updatedAt) { this.updatedAt = updatedAt; }
}
