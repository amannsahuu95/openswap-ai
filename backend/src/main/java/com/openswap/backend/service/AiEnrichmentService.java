package com.openswap.backend.service;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.fasterxml.jackson.databind.node.ArrayNode;
import com.fasterxml.jackson.databind.node.ObjectNode;
import com.openswap.backend.dto.ToolSubmissionRequest;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;

import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.time.Duration;
import java.util.Locale;

/**
 * Uses Gemini (GEMINI_API_KEY) to auto-enrich sparse community submissions with a
 * clean description, a benchmark-style quality estimate, and a category guess.
 * Falls back to deterministic heuristics when no key is configured or Gemini fails.
 */
@Service
public class AiEnrichmentService {

    private static final Logger log = LoggerFactory.getLogger(AiEnrichmentService.class);

    private static final String GEMINI_MODEL = "gemini-2.0-flash";
    private static final String GEMINI_ENDPOINT =
            "https://generativelanguage.googleapis.com/v1beta/models/" + GEMINI_MODEL + ":generateContent";
    private static final int MIN_DESCRIPTION_LENGTH = 60;

    private final ObjectMapper objectMapper;

    @Value("${gemini.api.key:}")
    private String geminiApiKey;

    public AiEnrichmentService(ObjectMapper objectMapper) {
        this.objectMapper = objectMapper;
    }

    public record EnrichmentResult(String description, Double qualityEstimate, String category, String source) {
    }

    public EnrichmentResult enrich(ToolSubmissionRequest request) {
        String userDescription = request.getDescription() == null ? "" : request.getDescription().trim();
        boolean minimalDetails = userDescription.length() < MIN_DESCRIPTION_LENGTH;

        String apiKey = resolveApiKey();
        if (apiKey != null) {
            try {
                EnrichmentResult gemini = callGemini(apiKey, request);
                if (gemini != null) {
                    String description;
                    if (minimalDetails) {
                        description = gemini.description() != null && !gemini.description().isBlank()
                                ? gemini.description()
                                : (!userDescription.isEmpty() ? userDescription : heuristicDescription(request));
                    } else {
                        description = userDescription;
                    }
                    return new EnrichmentResult(
                            description,
                            gemini.qualityEstimate() != null
                                    ? gemini.qualityEstimate()
                                    : heuristicQuality(request, userDescription),
                            gemini.category() != null ? gemini.category() : heuristicCategory(request),
                            "gemini"
                    );
                }
            } catch (Exception ex) {
                log.warn("Gemini submission enrichment failed, using heuristic fallback: {}", ex.getMessage());
            }
        }

        return new EnrichmentResult(
                minimalDetails || userDescription.isEmpty() ? heuristicDescription(request) : userDescription,
                heuristicQuality(request, userDescription),
                heuristicCategory(request),
                "heuristic"
        );
    }

    private EnrichmentResult callGemini(String apiKey, ToolSubmissionRequest request) throws Exception {
        String prompt = "You are an editor for OpenSwap AI, a directory of free open-source alternatives to paid AI tools.\n\n"
                + "A community member submitted this tool:\n"
                + "- Paid tool it replaces: " + safe(request.getPaidToolName()) + "\n"
                + "- Free alternative name: " + safe(request.getAltName()) + "\n"
                + "- Repository / website: " + safe(request.getRepoUrl()) + "\n"
                + "- License: " + safe(request.getLicense()) + "\n"
                + "- Install command: " + safe(request.getInstallCommand()) + "\n"
                + "- User-provided description (may be empty): " + safe(request.getDescription()) + "\n\n"
                + "Write a clean, factual 1-2 sentence description (maximum 220 characters) explaining what the free alternative does "
                + "and why it is a strong open-source replacement for the paid tool. Do not invent specific features if unsure.\n"
                + "Also estimate its output quality on a 0-10 benchmark scale as a realistic number for current open-source AI tools "
                + "(typically between 7.0 and 9.7), and choose the best category from: Coding, Voice, Music, Image, Video, Assistant, Research, Presentation, Productivity.\n\n"
                + "Reply with ONLY a valid JSON object matching this exact schema:\n"
                + "{\"description\": \"<clean 1-2 sentence description>\", \"qualityEstimate\": 8.6, \"category\": \"<one category>\"}\n"
                + "Do not include markdown, code fences, or any text outside the JSON object.";

        ObjectNode root = objectMapper.createObjectNode();
        ArrayNode contents = root.putArray("contents");
        ObjectNode content = contents.addObject();
        content.put("role", "user");
        ArrayNode parts = content.putArray("parts");
        parts.addObject().put("text", prompt);

        ObjectNode generationConfig = root.putObject("generationConfig");
        generationConfig.put("temperature", 0.4);
        generationConfig.put("maxOutputTokens", 400);
        generationConfig.put("responseMimeType", "application/json");

        String body = objectMapper.writeValueAsString(root);
        HttpClient client = HttpClient.newBuilder().connectTimeout(Duration.ofSeconds(8)).build();
        HttpRequest httpRequest = HttpRequest.newBuilder()
                .uri(URI.create(GEMINI_ENDPOINT + "?key=" + apiKey))
                .timeout(Duration.ofSeconds(22))
                .header("Content-Type", "application/json")
                .POST(HttpRequest.BodyPublishers.ofString(body))
                .build();

        HttpResponse<String> response = client.send(httpRequest, HttpResponse.BodyHandlers.ofString());
        if (response.statusCode() != 200) {
            log.warn("Gemini enrichment returned HTTP {}; using heuristic fallback.", response.statusCode());
            return null;
        }

        JsonNode responseRoot = objectMapper.readTree(response.body());
        JsonNode textNode = responseRoot.path("candidates").path(0).path("content").path("parts").path(0).path("text");
        if (textNode.isMissingNode() || textNode.asText().isBlank()) {
            return null;
        }
        return parseGeminiEnrichment(textNode.asText());
    }

    private EnrichmentResult parseGeminiEnrichment(String rawText) {
        String json = rawText.trim();
        if (json.startsWith("```")) {
            int firstNewline = json.indexOf('\n');
            if (firstNewline >= 0) {
                json = json.substring(firstNewline + 1);
            }
            if (json.endsWith("```")) {
                json = json.substring(0, json.length() - 3);
            }
            json = json.trim();
        }
        int start = json.indexOf('{');
        int end = json.lastIndexOf('}');
        if (start >= 0 && end > start) {
            json = json.substring(start, end + 1);
        }

        try {
            JsonNode parsed = objectMapper.readTree(json);
            String description = parsed.path("description").asText("").trim();
            double quality = parsed.path("qualityEstimate").asDouble(Double.NaN);
            String category = normalizeCategory(parsed.path("category").asText(""));

            if (description.isBlank() && Double.isNaN(quality)) {
                return null;
            }
            return new EnrichmentResult(
                    description.isBlank() ? null : truncate(description, 500),
                    Double.isNaN(quality) ? null : clampQuality(quality),
                    category.isBlank() ? null : category,
                    "gemini"
            );
        } catch (Exception ex) {
            log.warn("Could not parse Gemini enrichment JSON: {}", ex.getMessage());
            return null;
        }
    }

    private String heuristicDescription(ToolSubmissionRequest request) {
        String altName = safe(request.getAltName());
        String paidTool = safe(request.getPaidToolName());
        String license = safe(request.getLicense());
        String repoUrl = safe(request.getRepoUrl());
        String installCommand = safe(request.getInstallCommand());
        String category = heuristicCategory(request).toLowerCase(Locale.ROOT);

        StringBuilder sb = new StringBuilder();
        sb.append(altName).append(" is an open-source ").append(category).append(" tool");
        if (!paidTool.isBlank()) {
            sb.append(" and a free alternative to ").append(paidTool);
        }
        sb.append('.');
        if (!license.isBlank()) {
            sb.append(" Released under the ").append(license).append(" license.");
        }
        if (!repoUrl.isBlank()) {
            sb.append(" Self-host it from ").append(repoUrl).append('.');
        }
        if (!installCommand.isBlank()) {
            sb.append(" Quick start: ").append(installCommand).append('.');
        }
        return truncate(sb.toString(), 500);
    }

    private Double heuristicQuality(ToolSubmissionRequest request, String description) {
        double score = 7.9;
        int descLength = description == null ? 0 : description.trim().length();
        if (descLength >= MIN_DESCRIPTION_LENGTH) {
            score += 0.4;
        } else if (descLength >= 20) {
            score += 0.2;
        }
        if (!safe(request.getLicense()).isBlank()) {
            score += 0.2;
        }
        if (safe(request.getRepoUrl()).toLowerCase(Locale.ROOT).contains("github.com")) {
            score += 0.2;
        }
        if (!safe(request.getInstallCommand()).isBlank()) {
            score += 0.1;
        }
        score += (Math.abs(safe(request.getAltName()).hashCode()) % 5) / 10.0;
        return clampQuality(score);
    }

    private String heuristicCategory(ToolSubmissionRequest request) {
        String text = (safe(request.getAltName()) + " " + safe(request.getPaidToolName()) + " "
                + safe(request.getDescription())).toLowerCase(Locale.ROOT);
        if (containsAny(text, "music", "song", "melody", "melodies", "lyrics", "vocal", "singing", "singer", "instrumental", "beat", "soundtrack", "suno", "udio")) {
            return "Music";
        }
        if (containsAny(text, "voice", "speech", "tts", "audio", "transcri", "whisper", "sound")) {
            return "Voice";
        }
        if (containsAny(text, "video", "avatar", "animation", "lip-sync", "lipsync")) {
            return "Video";
        }
        if (containsAny(text, "image", "diffusion", "photo", "art", "design", "vision")) {
            return "Image";
        }
        if (containsAny(text, "code", "coding", "developer", "programming", "ide", "cursor", "copilot")) {
            return "Coding";
        }
        if (containsAny(text, "slide", "presentation", "deck", "ppt")) {
            return "Presentation";
        }
        if (containsAny(text, "note", "wiki", "knowledge", "workspace", "notion", "docs", "documentation")) {
            return "Productivity";
        }
        if (containsAny(text, "search", "research", "rag", "browse", "citation")) {
            return "Research";
        }
        return "Assistant";
    }

    private static String normalizeCategory(String category) {
        if (category == null || category.isBlank()) {
            return "";
        }
        String value = category.trim().toLowerCase(Locale.ROOT);
        if (value.contains("coding") || value.contains("code")) return "Coding";
        if (value.contains("music") || value.contains("song")) return "Music";
        if (value.contains("voice") || value.contains("audio")) return "Voice";
        if (value.contains("image")) return "Image";
        if (value.contains("video")) return "Video";
        if (value.contains("presentation") || value.contains("slide")) return "Presentation";
        if (value.contains("productivity") || value.contains("note")) return "Productivity";
        if (value.contains("research")) return "Research";
        if (value.contains("assistant") || value.contains("chat")) return "Assistant";
        return "";
    }

    private static boolean containsAny(String text, String... keywords) {
        for (String keyword : keywords) {
            if (text.contains(keyword)) {
                return true;
            }
        }
        return false;
    }

    private Double clampQuality(double value) {
        double clamped = Math.max(5.0, Math.min(10.0, value));
        return Math.round(clamped * 10.0) / 10.0;
    }

    private String resolveApiKey() {
        if (geminiApiKey != null && !geminiApiKey.isBlank()) {
            return geminiApiKey.trim();
        }
        String key = System.getenv("GEMINI_API_KEY");
        if (key == null || key.isBlank()) {
            key = System.getenv("GOOGLE_API_KEY");
        }
        return key == null || key.isBlank() ? null : key.trim();
    }

    private static String safe(String value) {
        return value == null ? "" : value.trim();
    }

    private static String truncate(String text, int max) {
        String clean = text.replaceAll("\\s+", " ").trim();
        return clean.length() <= max ? clean : clean.substring(0, max - 3) + "...";
    }
}
