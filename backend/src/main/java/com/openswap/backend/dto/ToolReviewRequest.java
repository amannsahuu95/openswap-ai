package com.openswap.backend.dto;

import io.swagger.v3.oas.annotations.media.Schema;

@Schema(description = "Community tip or real-world review for a paid AI tool's free swaps")
public class ToolReviewRequest {

    @Schema(
            description = "Display name of the person sharing the tip",
            example = "Priya N.",
            requiredMode = Schema.RequiredMode.REQUIRED
    )
    private String authorName;

    @Schema(
            description = "Optional hardware tag shown next to the author name",
            example = "RTX 3060 · 12GB VRAM"
    )
    private String hardwareTag;

    @Schema(
            description = "The tip or review text",
            example = "Aider with a local Qwen2.5-Coder model replaced my subscription for most day-to-day edits.",
            requiredMode = Schema.RequiredMode.REQUIRED
    )
    private String tipText;

    public ToolReviewRequest() {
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
}
