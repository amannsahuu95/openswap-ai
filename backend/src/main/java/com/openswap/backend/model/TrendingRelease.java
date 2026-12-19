package com.openswap.backend.model;

import jakarta.persistence.*;
import java.time.LocalDateTime;

@Entity
@Table(
        name = "trending_releases",
        uniqueConstraints = @UniqueConstraint(name = "uk_trending_repo_url", columnNames = "repo_url")
)
public class TrendingRelease {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false)
    private String name;

    @Column(name = "repo_url", nullable = false, length = 500)
    private String repoUrl;

    private String stars;

    @Column(length = 1000)
    private String description;

    private String category;

    private LocalDateTime discoveredDate;

    public TrendingRelease() {
    }

    public TrendingRelease(String name, String repoUrl, String stars, String description, String category, LocalDateTime discoveredDate) {
        this.name = name;
        this.repoUrl = repoUrl;
        this.stars = stars;
        this.description = description;
        this.category = category;
        this.discoveredDate = discoveredDate != null ? discoveredDate : LocalDateTime.now();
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

    public String getRepoUrl() {
        return repoUrl;
    }

    public void setRepoUrl(String repoUrl) {
        this.repoUrl = repoUrl;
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

    public String getCategory() {
        return category;
    }

    public void setCategory(String category) {
        this.category = category;
    }

    public LocalDateTime getDiscoveredDate() {
        return discoveredDate;
    }

    public void setDiscoveredDate(LocalDateTime discoveredDate) {
        this.discoveredDate = discoveredDate;
    }
}
