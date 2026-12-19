package com.openswap.backend.model;

import jakarta.persistence.*;
import java.time.LocalDateTime;

@Entity
@Table(name = "tool_reviews", indexes = {
        @Index(name = "idx_tool_reviews_paid_tool_slug", columnList = "paid_tool_slug")
})
public class ToolReview {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "paid_tool_slug", nullable = false)
    private String paidToolSlug;

    @Column(nullable = false, length = 80)
    private String authorName;

    @Column(length = 80)
    private String hardwareTag;

    @Column(nullable = false, length = 2000)
    private String tipText;

    @Column(nullable = false)
    private LocalDateTime createdAt;

    public ToolReview() {
        this.createdAt = LocalDateTime.now();
    }

    public ToolReview(String paidToolSlug, String authorName, String hardwareTag, String tipText) {
        this();
        this.paidToolSlug = paidToolSlug;
        this.authorName = authorName;
        this.hardwareTag = hardwareTag;
        this.tipText = tipText;
    }

    public Long getId() {
        return id;
    }

    public void setId(Long id) {
        this.id = id;
    }

    public String getPaidToolSlug() {
        return paidToolSlug;
    }

    public void setPaidToolSlug(String paidToolSlug) {
        this.paidToolSlug = paidToolSlug;
    }

    public String getAuthorName() {
        return authorName;
    }

    public void setAuthorName(String authorName) {
        this.authorName = authorName;
    }

    public String getHardwareTag() {
        return hardwareTag;
    }

    public void setHardwareTag(String hardwareTag) {
        this.hardwareTag = hardwareTag;
    }

    public String getTipText() {
        return tipText;
    }

    public void setTipText(String tipText) {
        this.tipText = tipText;
    }

    public LocalDateTime getCreatedAt() {
        return createdAt;
    }

    public void setCreatedAt(LocalDateTime createdAt) {
        this.createdAt = createdAt;
    }
}
