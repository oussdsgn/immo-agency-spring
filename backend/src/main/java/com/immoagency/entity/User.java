package com.immoagency.entity;

import com.immoagency.entity.enums.*;
import jakarta.persistence.*;
import java.math.BigDecimal;
import java.time.Instant;
import java.util.*;
import org.hibernate.annotations.JdbcTypeCode;
import org.hibernate.type.SqlTypes;

/** Compte (résident ou membre de l’agence). Le mot de passe n’est stocké que haché (BCrypt). */
@Entity
@Table(name = "users")
public class User {

    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    private UUID id;

    /** Agence d’un compte agence (agent ou demande d’accès) ; nulle pour un résident ou l’administrateur. */
    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "agency_id")
    private Agency agency;

    @Column(name = "email", nullable = false, unique = true, length = 254)
    private String email;

    @Column(name = "password_hash", nullable = false, length = 100)
    private String passwordHash;

    @Column(name = "full_name", nullable = false, length = 120)
    private String fullName;

    @Column(name = "phone", length = 30)
    private String phone;

    @Enumerated(EnumType.STRING)
    @Column(name = "role", nullable = false)
    private Role role;

    @Column(name = "pref_report_updates", nullable = false)
    private boolean prefReportUpdates;

    @Column(name = "pref_info_requests", nullable = false)
    private boolean prefInfoRequests;

    @Column(name = "pref_announcements", nullable = false)
    private boolean prefAnnouncements;

    @Column(name = "pref_listings", nullable = false)
    private boolean prefListings;

    @Column(name = "created_at", nullable = false)
    private Instant createdAt;

    public UUID getId() {
        return id;
    }

    public void setId(UUID id) {
        this.id = id;
    }

    public String getEmail() {
        return email;
    }

    public void setEmail(String email) {
        this.email = email;
    }

    public String getPasswordHash() {
        return passwordHash;
    }

    public void setPasswordHash(String passwordHash) {
        this.passwordHash = passwordHash;
    }

    public String getFullName() {
        return fullName;
    }

    public void setFullName(String fullName) {
        this.fullName = fullName;
    }

    public String getPhone() {
        return phone;
    }

    public void setPhone(String phone) {
        this.phone = phone;
    }

    public Role getRole() {
        return role;
    }

    public void setRole(Role role) {
        this.role = role;
    }

    public boolean isPrefReportUpdates() {
        return prefReportUpdates;
    }

    public void setPrefReportUpdates(boolean prefReportUpdates) {
        this.prefReportUpdates = prefReportUpdates;
    }

    public boolean isPrefInfoRequests() {
        return prefInfoRequests;
    }

    public void setPrefInfoRequests(boolean prefInfoRequests) {
        this.prefInfoRequests = prefInfoRequests;
    }

    public boolean isPrefAnnouncements() {
        return prefAnnouncements;
    }

    public void setPrefAnnouncements(boolean prefAnnouncements) {
        this.prefAnnouncements = prefAnnouncements;
    }

    public boolean isPrefListings() {
        return prefListings;
    }

    public void setPrefListings(boolean prefListings) {
        this.prefListings = prefListings;
    }

    public Instant getCreatedAt() {
        return createdAt;
    }

    public void setCreatedAt(Instant createdAt) {
        this.createdAt = createdAt;
    }

    public Agency getAgency() {
        return agency;
    }

    public void setAgency(Agency agency) {
        this.agency = agency;
    }
}
