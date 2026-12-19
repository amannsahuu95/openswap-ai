package com.openswap.backend.model;

import jakarta.persistence.*;
import java.util.ArrayList;
import java.util.List;

@Entity
@Table(name = "paid_tools")
public class PaidTool {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false, unique = true)
    private String name;

    @Column(nullable = false, unique = true)
    private String slug;

    @Column(nullable = false)
    private String category;

    private String pricing;

    @Column(length = 1000)
    private String description;

    private String logoUrl;

    @OneToMany(mappedBy = "paidTool", cascade = CascadeType.ALL, orphanRemoval = true, fetch = FetchType.EAGER)
    private List<FreeAlternative> freeAlternatives = new ArrayList<>();

    public PaidTool() {
    }

    public PaidTool(Long id, String name, String slug, String category, String pricing, String description, String logoUrl, List<FreeAlternative> freeAlternatives) {
        this.id = id;
        this.name = name;
        this.slug = slug;
        this.category = category;
        this.pricing = pricing;
        this.description = description;
        this.logoUrl = logoUrl;
        this.freeAlternatives = freeAlternatives;
    }

    public Long getId() {
        return id;
    }

    public void setId(Long id) {
        this.id = id;
    }

    public String getName() {
        return name;
    }

    public void setName(String name) {
        this.name = name;
    }

    public String getSlug() {
        return slug;
    }

    public void setSlug(String slug) {
        this.slug = slug;
    }

    public String getCategory() {
        return category;
    }

    public void setCategory(String category) {
        this.category = category;
    }

    public String getPricing() {
        return pricing;
    }

    public void setPricing(String pricing) {
        this.pricing = pricing;
    }

    public String getDescription() {
        return description;
    }

    public void setDescription(String description) {
        this.description = description;
    }

    public String getLogoUrl() {
        return logoUrl;
    }

    public void setLogoUrl(String logoUrl) {
        this.logoUrl = logoUrl;
    }

    public List<FreeAlternative> getFreeAlternatives() {
        return freeAlternatives;
    }

    public void setFreeAlternatives(List<FreeAlternative> freeAlternatives) {
        this.freeAlternatives = freeAlternatives;
    }
}
