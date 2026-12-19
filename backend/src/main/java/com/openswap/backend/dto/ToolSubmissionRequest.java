package com.openswap.backend.dto;

import com.fasterxml.jackson.annotation.JsonAlias;
import io.swagger.v3.oas.annotations.media.Schema;

@Schema(description = "Community submission of a free open-source alternative to a paid AI tool")
public class ToolSubmissionRequest {

    @Schema(
            description = "Name of the paid AI tool the alternative replaces",
            example = "Claude Code",
            requiredMode = Schema.RequiredMode.REQUIRED
    )
    private String paidToolName;

    @Schema(
            description = "Name of the free open-source alternative",
            example = "Aider",
            requiredMode = Schema.RequiredMode.REQUIRED
    )
    @JsonAlias({"freeAlternativeName"})
    private String altName;

    @Schema(
            description = "GitHub repository or website URL for the alternative",
            example = "https://github.com/Aider-AI/aider"
    )
    @JsonAlias({"githubOrWebsiteUrl"})
    private String repoUrl;

    @Schema(
            description = "Open-source license of the alternative",
            example = "Apache 2.0"
    )
    @JsonAlias({"licenseType"})
    private String license;

    @Schema(
            description = "One-line install or run command",
            example = "pip install aider-chat"
    )
    private String installCommand;

    @Schema(
            description = "Short description of what the alternative does",
            example = "AI pair programming in your terminal, works with most LLMs."
    )
    private String description;

    public ToolSubmissionRequest() {
    }

    public String getPaidToolName() {
        return paidToolName;
    }

    public void setPaidToolName(String paidToolName) {
        this.paidToolName = paidToolName;
    }

    public String getAltName() {
        return altName;
    }

    public void setAltName(String altName) {
        this.altName = altName;
    }

    public String getRepoUrl() {
        return repoUrl;
    }

    public void setRepoUrl(String repoUrl) {
        this.repoUrl = repoUrl;
    }

    public String getLicense() {
        return license;
    }

    public void setLicense(String license) {
        this.license = license;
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
}
