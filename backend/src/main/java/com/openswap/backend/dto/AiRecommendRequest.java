package com.openswap.backend.dto;

import io.swagger.v3.oas.annotations.media.Schema;

@Schema(description = "Request body for the AI swap recommendation endpoint")
public class AiRecommendRequest {

    @Schema(
            description = "Natural-language description of what the user needs. English or Hinglish supported.",
            example = "I want a free offline video generator for my laptop",
            requiredMode = Schema.RequiredMode.REQUIRED
    )
    private String query;

    public AiRecommendRequest() {
    }

    public AiRecommendRequest(String query) {
        this.query = query;
    }

    public String getQuery() {
        return query;
    }

    public void setQuery(String query) {
        this.query = query;
    }
}
