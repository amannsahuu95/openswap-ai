package com.openswap.backend.model;

import com.fasterxml.jackson.annotation.JsonIgnoreProperties;
import jakarta.persistence.*;

@Entity
@Table(name = "free_alternatives")
public class FreeAlternative {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false)
    private String name;

    @Column(nullable = false)
    private String license;

    private String stars;

    @Column(length = 1500)
    private String description;

    @Column(length = 500)
    private String skipIf;

    @Column(length = 1000)
    private String installCommand;

    private String repoUrl;

    private String websiteUrl;

    private Integer upvotes = 0;

    private Integer reportCount = 0;

    private Double qualityScore;

    private Boolean isTopQualityPick = false;

    private String lastUpdated;

    private String lastSyncedAt;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "paid_tool_id", nullable = false)
    @JsonIgnoreProperties({"freeAlternatives"})
    private PaidTool paidTool;

    public FreeAlternative() {
    }

    public FreeAlternative(Long id, String name, String license, String stars, String description, String installCommand, String repoUrl, String websiteUrl, Integer upvotes, PaidTool paidTool) {
        this.id = id;
        this.name = name;
        this.license = license;
        this.stars = stars;
        this.description = description;
        this.installCommand = installCommand;
        this.repoUrl = repoUrl;
        this.websiteUrl = websiteUrl;
        this.upvotes = upvotes != null ? upvotes : 0;
        this.paidTool = paidTool;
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

    public String getLicense() {
        return license;
    }

    public void setLicense(String license) {
        this.license = license;
    }

    public String getStars() {
        return stars;
    }

    public void setStars(String stars) {
        this.stars = stars;
    }

    public String getDescription() {
        return description;
    }

    public void setDescription(String description) {
        this.description = description;
    }

    public String getSkipIf() {
        return skipIf;
    }

    public void setSkipIf(String skipIf) {
        this.skipIf = skipIf;
    }

    public String getInstallCommand() {
        return installCommand;
    }

    public void setInstallCommand(String installCommand) {
        this.installCommand = installCommand;
    }

    public String getRepoUrl() {
        return repoUrl;
    }

    public void setRepoUrl(String repoUrl) {
        this.repoUrl = repoUrl;
    }

    public String getWebsiteUrl() {
        return websiteUrl;
    }

    public void setWebsiteUrl(String websiteUrl) {
        this.websiteUrl = websiteUrl;
    }

    public Integer getUpvotes() {
        return upvotes;
    }

    public void setUpvotes(Integer upvotes) {
        this.upvotes = upvotes;
    }

    public Integer getReportCount() {
        return reportCount;
    }

    public void setReportCount(Integer reportCount) {
        this.reportCount = reportCount;
    }

    public PaidTool getPaidTool() {
        return paidTool;
    }

    public void setPaidTool(PaidTool paidTool) {
        this.paidTool = paidTool;
    }

    public Double getQualityScore() {
        return qualityScore;
    }

    public void setQualityScore(Double qualityScore) {
        this.qualityScore = qualityScore;
    }

    public Boolean getIsTopQualityPick() {
        return isTopQualityPick;
    }

    public void setIsTopQualityPick(Boolean isTopQualityPick) {
        this.isTopQualityPick = isTopQualityPick;
    }

    public String getLastUpdated() {
        return lastUpdated;
    }

    public void setLastUpdated(String lastUpdated) {
        this.lastUpdated = lastUpdated;
    }

    public String getLastSyncedAt() {
        return lastSyncedAt;
    }

    public void setLastSyncedAt(String lastSyncedAt) {
        this.lastSyncedAt = lastSyncedAt;
    }
}
