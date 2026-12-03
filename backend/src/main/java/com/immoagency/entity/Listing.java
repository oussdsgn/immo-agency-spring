package com.immoagency.entity;

import com.immoagency.entity.enums.*;
import jakarta.persistence.*;
import java.math.BigDecimal;
import java.time.Instant;
import java.util.*;
import org.hibernate.annotations.JdbcTypeCode;
import org.hibernate.type.SqlTypes;

/** Bien proposé à la vente ou à la location. */
@Entity
@Table(name = "listings")
public class Listing {

    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    private UUID id;

    /** Agence qui propose le bien. */
    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "agency_id")
    private Agency agency;

    @Column(name = "title_fr", nullable = false, length = 160)
    private String titleFr;

    @Column(name = "title_ar", nullable = false, length = 160)
    private String titleAr;

    @Column(name = "description_fr", nullable = false, length = 2000)
    private String descriptionFr;

    @Column(name = "description_ar", nullable = false, length = 2000)
    private String descriptionAr;

    @Enumerated(EnumType.STRING)
    @Column(name = "kind", nullable = false)
    private ListingKind kind;

    @Enumerated(EnumType.STRING)
    @Column(name = "transaction", nullable = false)
    private ListingTransaction transaction;

    @Column(name = "city", nullable = false, length = 80)
    private String city;

    @Column(name = "district", length = 80)
    private String district;

    @Column(name = "area_sqm", precision = 7, scale = 2)
    private BigDecimal areaSqm;

    @Column(name = "rooms")
    private Integer rooms;

    @Column(name = "bedrooms")
    private Integer bedrooms;

    @Column(name = "price", precision = 14, scale = 2)
    private BigDecimal price;

    @ElementCollection
    @CollectionTable(name = "listing_features", joinColumns = @JoinColumn(name = "listing_id"))
    @Column(name = "feature", length = 20)
    private Set<String> features = new HashSet<>();

    @Column(name = "palette", nullable = false, length = 20)
    private String palette;

    @Column(name = "style", nullable = false, length = 20)
    private String style;

    @Column(name = "photo", length = 20)
    private String photo;

    @Column(name = "floors", nullable = false)
    private int floors;

    @Column(name = "published", nullable = false)
    private boolean published;

    @Column(name = "created_at", nullable = false)
    private Instant createdAt;

    public UUID getId() {
        return id;
    }

    public void setId(UUID id) {
        this.id = id;
    }

    public String getTitleFr() {
        return titleFr;
    }

    public void setTitleFr(String titleFr) {
        this.titleFr = titleFr;
    }

    public String getTitleAr() {
        return titleAr;
    }

    public void setTitleAr(String titleAr) {
        this.titleAr = titleAr;
    }

    public String getDescriptionFr() {
        return descriptionFr;
    }

    public void setDescriptionFr(String descriptionFr) {
        this.descriptionFr = descriptionFr;
    }

    public String getDescriptionAr() {
        return descriptionAr;
    }

    public void setDescriptionAr(String descriptionAr) {
        this.descriptionAr = descriptionAr;
    }

    public ListingKind getKind() {
        return kind;
    }

    public void setKind(ListingKind kind) {
        this.kind = kind;
    }

    public ListingTransaction getTransaction() {
        return transaction;
    }

    public void setTransaction(ListingTransaction transaction) {
        this.transaction = transaction;
    }

    public String getCity() {
        return city;
    }

    public void setCity(String city) {
        this.city = city;
    }

    public String getDistrict() {
        return district;
    }

    public void setDistrict(String district) {
        this.district = district;
    }

    public BigDecimal getAreaSqm() {
        return areaSqm;
    }

    public void setAreaSqm(BigDecimal areaSqm) {
        this.areaSqm = areaSqm;
    }

    public Integer getRooms() {
        return rooms;
    }

    public void setRooms(Integer rooms) {
        this.rooms = rooms;
    }

    public Integer getBedrooms() {
        return bedrooms;
    }

    public void setBedrooms(Integer bedrooms) {
        this.bedrooms = bedrooms;
    }

    public BigDecimal getPrice() {
        return price;
    }

    public void setPrice(BigDecimal price) {
        this.price = price;
    }

    public Set<String> getFeatures() {
        return features;
    }

    public void setFeatures(Set<String> features) {
        this.features = features;
    }

    public String getPalette() {
        return palette;
    }

    public void setPalette(String palette) {
        this.palette = palette;
    }

    public String getStyle() {
        return style;
    }

    public void setStyle(String style) {
        this.style = style;
    }

    public int getFloors() {
        return floors;
    }

    public void setFloors(int floors) {
        this.floors = floors;
    }

    public boolean isPublished() {
        return published;
    }

    public void setPublished(boolean published) {
        this.published = published;
    }

    public Instant getCreatedAt() {
        return createdAt;
    }

    public void setCreatedAt(Instant createdAt) {
        this.createdAt = createdAt;
    }

    public String getPhoto() {
        return photo;
    }

    public void setPhoto(String photo) {
        this.photo = photo;
    }

    public Agency getAgency() {
        return agency;
    }

    public void setAgency(Agency agency) {
        this.agency = agency;
    }
}
