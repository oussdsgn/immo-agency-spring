package com.immoagency.entity;

import jakarta.persistence.*;
import java.time.Instant;
import java.util.UUID;

/** Agence immobilière : elle gère ses résidences, ses techniciens, ses biens et son équipe. */
@Entity
@Table(name = "agencies")
public class Agency {

    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    private UUID id;

    @Column(name = "name", nullable = false, unique = true, length = 120)
    private String name;

    @Column(name = "city", nullable = false, length = 80)
    private String city = "";

    @Column(name = "phone", length = 30)
    private String phone;

    @Column(name = "email", length = 254)
    private String email;

    @Column(name = "created_at", nullable = false)
    private Instant createdAt;

    public UUID getId() {
        return id;
    }

    public void setId(UUID id) {
        this.id = id;
    }

    public String getName() {
        return name;
    }

    public void setName(String name) {
        this.name = name;
    }

    public String getCity() {
        return city;
    }

    public void setCity(String city) {
        this.city = city;
    }

    public String getPhone() {
        return phone;
    }

    public void setPhone(String phone) {
        this.phone = phone;
    }

    public String getEmail() {
        return email;
    }

    public void setEmail(String email) {
        this.email = email;
    }

    public Instant getCreatedAt() {
        return createdAt;
    }

    public void setCreatedAt(Instant createdAt) {
        this.createdAt = createdAt;
    }

    @Column(nullable = false)
    private boolean active = true;

    @Column(name = "suspended_at")
    private java.time.Instant suspendedAt;

    @Column(name = "suspension_reason", length = 500)
    private String suspensionReason;

    public boolean isActive() { return active; }
    public void setActive(boolean active) { this.active = active; }
    public java.time.Instant getSuspendedAt() { return suspendedAt; }
    public void setSuspendedAt(java.time.Instant suspendedAt) { this.suspendedAt = suspendedAt; }
    public String getSuspensionReason() { return suspensionReason; }
    public void setSuspensionReason(String suspensionReason) { this.suspensionReason = suspensionReason; }

    // ---- Fiche client : identité légale, interlocuteur, contrat, images

    @Column(name = "address", length = 300)
    private String address;

    @Column(name = "website", length = 200)
    private String website;

    @Column(name = "legal_name", length = 200)
    private String legalName;

    @Column(name = "legal_form", length = 40)
    private String legalForm;

    @Column(name = "rc_number", length = 40)
    private String rcNumber;

    @Column(name = "nif", length = 40)
    private String nif;

    @Column(name = "nis", length = 40)
    private String nis;

    @Column(name = "tax_article", length = 40)
    private String taxArticle;

    @Column(name = "legal_rep_name", length = 120)
    private String legalRepName;

    @Column(name = "legal_rep_title", length = 80)
    private String legalRepTitle;

    @Column(name = "contact_name", length = 120)
    private String contactName;

    @Column(name = "contact_phone", length = 30)
    private String contactPhone;

    @Column(name = "contact_email", length = 254)
    private String contactEmail;

    @Column(name = "contract_number", length = 60)
    private String contractNumber;

    @Column(name = "contract_plan", length = 60)
    private String contractPlan;

    @Column(name = "contract_start")
    private java.time.LocalDate contractStart;

    @Column(name = "contract_end")
    private java.time.LocalDate contractEnd;

    @Column(name = "contract_auto_renew", nullable = false)
    private boolean contractAutoRenew;

    @Column(name = "monthly_fee", precision = 12, scale = 2)
    private java.math.BigDecimal monthlyFee;

    @Column(name = "billing_email", length = 254)
    private String billingEmail;

    @Column(name = "notes", length = 2000)
    private String notes;

    @Column(name = "logo_version")
    private Long logoVersion;

    @Column(name = "cover_version")
    private Long coverVersion;

    public String getAddress() { return address; }
    public void setAddress(String address) { this.address = address; }
    public String getWebsite() { return website; }
    public void setWebsite(String website) { this.website = website; }
    public String getLegalName() { return legalName; }
    public void setLegalName(String legalName) { this.legalName = legalName; }
    public String getLegalForm() { return legalForm; }
    public void setLegalForm(String legalForm) { this.legalForm = legalForm; }
    public String getRcNumber() { return rcNumber; }
    public void setRcNumber(String rcNumber) { this.rcNumber = rcNumber; }
    public String getNif() { return nif; }
    public void setNif(String nif) { this.nif = nif; }
    public String getNis() { return nis; }
    public void setNis(String nis) { this.nis = nis; }
    public String getTaxArticle() { return taxArticle; }
    public void setTaxArticle(String taxArticle) { this.taxArticle = taxArticle; }
    public String getLegalRepName() { return legalRepName; }
    public void setLegalRepName(String legalRepName) { this.legalRepName = legalRepName; }
    public String getLegalRepTitle() { return legalRepTitle; }
    public void setLegalRepTitle(String legalRepTitle) { this.legalRepTitle = legalRepTitle; }
    public String getContactName() { return contactName; }
    public void setContactName(String contactName) { this.contactName = contactName; }
    public String getContactPhone() { return contactPhone; }
    public void setContactPhone(String contactPhone) { this.contactPhone = contactPhone; }
    public String getContactEmail() { return contactEmail; }
    public void setContactEmail(String contactEmail) { this.contactEmail = contactEmail; }
    public String getContractNumber() { return contractNumber; }
    public void setContractNumber(String contractNumber) { this.contractNumber = contractNumber; }
    public String getContractPlan() { return contractPlan; }
    public void setContractPlan(String contractPlan) { this.contractPlan = contractPlan; }
    public java.time.LocalDate getContractStart() { return contractStart; }
    public void setContractStart(java.time.LocalDate contractStart) { this.contractStart = contractStart; }
    public java.time.LocalDate getContractEnd() { return contractEnd; }
    public void setContractEnd(java.time.LocalDate contractEnd) { this.contractEnd = contractEnd; }
    public boolean isContractAutoRenew() { return contractAutoRenew; }
    public void setContractAutoRenew(boolean contractAutoRenew) { this.contractAutoRenew = contractAutoRenew; }
    public java.math.BigDecimal getMonthlyFee() { return monthlyFee; }
    public void setMonthlyFee(java.math.BigDecimal monthlyFee) { this.monthlyFee = monthlyFee; }
    public String getBillingEmail() { return billingEmail; }
    public void setBillingEmail(String billingEmail) { this.billingEmail = billingEmail; }
    public String getNotes() { return notes; }
    public void setNotes(String notes) { this.notes = notes; }
    public Long getLogoVersion() { return logoVersion; }
    public void setLogoVersion(Long logoVersion) { this.logoVersion = logoVersion; }
    public Long getCoverVersion() { return coverVersion; }
    public void setCoverVersion(Long coverVersion) { this.coverVersion = coverVersion; }
}
