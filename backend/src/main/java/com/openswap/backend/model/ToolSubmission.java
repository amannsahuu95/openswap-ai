package com.openswap.backend.model;

import jakarta.persistence.*;
import java.time.LocalDateTime;

@Entity
@Table(name = "tool_submissions")
public class ToolSubmission {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false)
    private String paidToolName;

    @Column(nullable = false)
    private String freeAlternativeName;

    private String githubOrWebsiteUrl;

    private String licenseType;

    private String installCommand;

    @Column(length = 1000)
    private String description;

    private Double qualityEstimate;

    private String enrichmentSource;

    private LocalDateTime submittedAt;

    public ToolSubmission() {
        this.submittedAt = LocalDateTime.now();
    }

    public ToolSubmission(Long id, String paidToolName, String freeAlternativeName, String githubOrWebsiteUrl, String licenseType, String installCommand, String description, LocalDateTime submittedAt) {
        this.id = id;
        this.paidToolName = paidToolName;
        this.freeAlternativeName = freeAlternativeName;
        this.githubOrWebsiteUrl = githubOrWebsiteUrl;
        this.licenseType = licenseType;
        this.installCommand = installCommand;
        this.description = description;
        this.submittedAt = submittedAt != null ? submittedAt : LocalDateTime.now();
    }

    public Long getId() {
        return id;
    }

    public void setId(Long id) {
        this.id = id;
    }

    public String getPaidToolName() {
        return paidToolName;
    }

    public void setPaidToolName(String paidToolName) {
        this.paidToolName = paidToolName;
    }

    public String getFreeAlternativeName() {
        return freeAlternativeName;
    }

    public void setFreeAlternativeName(String freeAlternativeName) {
        this.freeAlternativeName = freeAlternativeName;
    }

    public String getGithubOrWebsiteUrl() {
        return githubOrWebsiteUrl;
    }

    public void setGithubOrWebsiteUrl(String githubOrWebsiteUrl) {
        this.githubOrWebsiteUrl = githubOrWebsiteUrl;
    }

    public String getLicenseType() {
        return licenseType;
    }

    public void setLicenseType(String licenseType) {
        this.licenseType = licenseType;
    }

    public String getInstallCommand() {
        return installCommand;
    }

    public void setInstallCommand(String installCommand) {
        this.installCommand = installCommand;
    }

    public String getDescription() {
        return description;
    }

    public void setDescription(String description) {
        this.description = description;
    }

    public Double getQualityEstimate() {
        return qualityEstimate;
    }

    public void setQualityEstimate(Double qualityEstimate) {
        this.qualityEstimate = qualityEstimate;
    }

    public String getEnrichmentSource() {
        return enrichmentSource;
    }

    public void setEnrichmentSource(String enrichmentSource) {
        this.enrichmentSource = enrichmentSource;
    }

    public LocalDateTime getSubmittedAt() {
        return submittedAt;
    }

    public void setSubmittedAt(LocalDateTime submittedAt) {
        this.submittedAt = submittedAt;
    }
}
