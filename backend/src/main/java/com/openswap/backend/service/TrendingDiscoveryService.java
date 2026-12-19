package com.openswap.backend.service;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.openswap.backend.model.FreeAlternative;
import com.openswap.backend.model.TrendingRelease;
import com.openswap.backend.repository.FreeAlternativeRepository;
import com.openswap.backend.repository.TrendingReleaseRepository;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpHeaders;
import org.springframework.http.ResponseEntity;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Service;
import org.springframework.web.client.RestClient;
import org.springframework.web.client.RestClientResponseException;
import org.springframework.web.util.UriComponentsBuilder;

import java.net.URI;
import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.HashSet;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Set;
import java.util.concurrent.atomic.AtomicBoolean;
import java.util.regex.Pattern;

/**
 * Auto-discovers freshly updated, popular open-source AI repositories from GitHub's
 * public search API and stores the best new ones as trending releases.
 *
 * Runs automatically on startup and every 12 hours, and can be triggered manually
 * via POST /api/tools/discover.
 */
@Service
public class TrendingDiscoveryService {

    private static final Logger log = LoggerFactory.getLogger(TrendingDiscoveryService.class);

    private static final int MAX_NEW_PER_RUN = 6;
    private static final int PER_PAGE = 25;
    private static final String PRIMARY_QUERY =
            "(ai OR llm OR agent) in:name,description stars:>2000 fork:false archived:false";
    private static final String FALLBACK_QUERY =
            "ai in:name,description stars:>2000 fork:false archived:false";

    private final TrendingReleaseRepository trendingReleaseRepository;
    private final FreeAlternativeRepository freeAlternativeRepository;
    private final RestClient restClient;
    private final ObjectMapper objectMapper;
    private final String token;

    private final AtomicBoolean running = new AtomicBoolean(false);

    public TrendingDiscoveryService(TrendingReleaseRepository trendingReleaseRepository,
                                    FreeAlternativeRepository freeAlternativeRepository,
                                    ObjectMapper objectMapper,
                                    @Value("${github.api.token:}") String token) {
        this.trendingReleaseRepository = trendingReleaseRepository;
        this.freeAlternativeRepository = freeAlternativeRepository;
        this.objectMapper = objectMapper;
        this.token = token == null ? "" : token.trim();
        this.restClient = RestClient.builder()
                .baseUrl("https://api.github.com")
                .defaultHeader(HttpHeaders.ACCEPT, "application/vnd.github+json")
                .defaultHeader(HttpHeaders.USER_AGENT, "OpenSwap-AI-Trending-Discovery")
                .defaultHeader("X-GitHub-Api-Version", "2022-11-28")
                .build();
    }

    /**
     * Startup + every-12-hours autopilot discovery.
     */
    @Scheduled(
            initialDelayString = "${openswap.trending.discover.initial-delay-ms:20000}",
            fixedDelayString = "${openswap.trending.discover.interval-ms:43200000}"
    )
    public void scheduledDiscoverTrending() {
        try {
            Map<String, Object> result = discoverTrending();
            log.info("Scheduled trending discovery complete — {}", result.get("message"));
        } catch (Exception e) {
            log.warn("Scheduled trending discovery failed: {}", e.getMessage());
        }
    }

    /**
     * Queries GitHub's repository search API for recently updated AI projects and
     * persists up to {@value #MAX_NEW_PER_RUN} previously unseen repositories.
     */
    public Map<String, Object> discoverTrending() {
        if (!running.compareAndSet(false, true)) {
            Map<String, Object> busy = new LinkedHashMap<>();
            busy.put("message", "Trending discovery is already running. Please wait a moment.");
            busy.put("discovered", 0);
            busy.put("skipped", 0);
            busy.put("rateLimited", false);
            busy.put("inProgress", true);
            return busy;
        }

        long startMs = System.currentTimeMillis();
        int discovered = 0;
        int skipped = 0;
        boolean rateLimited = false;
        String message;
        List<TrendingRelease> savedReleases = new ArrayList<>();

        try {
            Set<String> knownRepoUrls = loadKnownRepoUrls();
            SearchOutcome outcome = searchRepositories(PRIMARY_QUERY);
            if (outcome.needsFallbackQuery()) {
                outcome = searchRepositories(FALLBACK_QUERY);
            }

            if (outcome.rateLimited()) {
                rateLimited = true;
                message = "GitHub search API rate limit reached — no new releases discovered this run. "
                        + "Set GITHUB_TOKEN for a higher limit or try again later.";
            } else if (outcome.items() == null) {
                message = "Could not reach GitHub's search API. No new releases discovered this run.";
            } else {
                int totalFound = outcome.items().size();
                for (JsonNode item : outcome.items()) {
                    if (discovered >= MAX_NEW_PER_RUN) {
                        break;
                    }
                    String repoUrl = text(item, "html_url");
                    String fullName = text(item, "full_name");
                    String description = text(item, "description");
                    long stars = item.path("stargazers_count").asLong(0);
                    boolean fork = item.path("fork").asBoolean(false);
                    boolean archived = item.path("archived").asBoolean(false);

                    if (repoUrl == null || fullName == null || description == null || description.isBlank()) {
                        skipped++;
                        continue;
                    }
                    if (fork || archived || stars <= 2000) {
                        skipped++;
                        continue;
                    }
                    if (knownRepoUrls.contains(normalize(repoUrl))) {
                        skipped++;
                        continue;
                    }

                    String category = classify(fullName, description, item.path("topics"));
                    TrendingRelease release = new TrendingRelease(
                            fullName,
                            repoUrl,
                            GitHubSyncService.formatStars(stars),
                            truncate(description, 300),
                            category,
                            LocalDateTime.now()
                    );
                    try {
                        TrendingRelease saved = trendingReleaseRepository.save(release);
                        savedReleases.add(saved);
                        knownRepoUrls.add(normalize(repoUrl));
                        discovered++;
                    } catch (Exception e) {
                        skipped++;
                        log.debug("Could not save trending release {}: {}", fullName, e.getMessage());
                    }
                }

                if (discovered > 0) {
                    message = String.format(
                            "Auto-discovered %d fresh AI repos from GitHub (scanned %d recently updated projects).",
                            discovered, totalFound
                    );
                } else {
                    message = String.format(
                            "Scanned %d recently updated AI repos — no new releases this run. Check back soon.",
                            totalFound
                    );
                }
            }
        } catch (Exception e) {
            log.warn("Trending discovery failed: {}", e.getMessage());
            message = "Trending discovery failed: " + e.getMessage();
        } finally {
            running.set(false);
        }

        Map<String, Object> result = new LinkedHashMap<>();
        result.put("message", message);
        result.put("discovered", discovered);
        result.put("skipped", skipped);
        result.put("rateLimited", rateLimited);
        result.put("lastDiscoveredAt", trendingReleaseRepository.findTopByOrderByDiscoveredDateDesc()
                .map(r -> r.getDiscoveredDate().toString())
                .orElse(null));
        result.put("durationMs", System.currentTimeMillis() - startMs);
        result.put("inProgress", false);
        result.put("releases", savedReleases);
        return result;
    }

    private SearchOutcome searchRepositories(String query) {
        URI uri = UriComponentsBuilder.fromUriString("https://api.github.com")
                .path("/search/repositories")
                .queryParam("q", query)
                .queryParam("sort", "updated")
                .queryParam("order", "desc")
                .queryParam("per_page", PER_PAGE)
                .build()
                .encode()
                .toUri();

        try {
            RestClient.RequestHeadersSpec<?> spec = restClient.get().uri(uri);
            if (!token.isEmpty()) {
                spec = spec.header(HttpHeaders.AUTHORIZATION, "Bearer " + token);
            }
            ResponseEntity<String> response = spec.retrieve().toEntity(String.class);
            int remaining = parseHeaderInt(
                    response.getHeaders().getFirst("X-RateLimit-Remaining"), -1
            );
            String body = response.getBody();
            if (body == null || body.isBlank()) {
                return SearchOutcome.failure("Empty response from GitHub search API", remaining, false);
            }
            JsonNode root = objectMapper.readTree(body);
            JsonNode items = root.path("items");
            if (!items.isArray()) {
                return SearchOutcome.failure("Unexpected GitHub search response shape", remaining, false);
            }
            List<JsonNode> itemList = new ArrayList<>();
            items.forEach(itemList::add);
            return SearchOutcome.success(itemList, remaining);
        } catch (RestClientResponseException ex) {
            int status = ex.getStatusCode().value();
            String body = ex.getResponseBodyAsString();
            String lowerBody = body == null ? "" : body.toLowerCase(Locale.ROOT);
            HttpHeaders headers = ex.getResponseHeaders();
            int remaining = headers != null
                    ? parseHeaderInt(headers.getFirst("X-RateLimit-Remaining"), -1)
                    : -1;
            boolean rateLimited = status == 429
                    || (status == 403 && (remaining == 0 || lowerBody.contains("rate limit")));
            if (rateLimited) {
                log.warn("GitHub search API rate limit reached while discovering trending repos");
                return SearchOutcome.failure("Rate limited", remaining, true);
            }
            boolean fallback = status == 422;
            log.warn("GitHub search API returned HTTP {} — {}", status,
                    fallback ? "retrying with fallback query" : "discovery skipped this run");
            return SearchOutcome.failure("HTTP " + status, remaining, false, fallback);
        } catch (Exception ex) {
            log.warn("GitHub search request failed: {}", ex.getMessage());
            return SearchOutcome.failure(ex.getMessage(), -1, false);
        }
    }

    private Set<String> loadKnownRepoUrls() {
        Set<String> known = new HashSet<>();
        try {
            for (FreeAlternative alt : freeAlternativeRepository.findAll()) {
                if (alt.getRepoUrl() != null && !alt.getRepoUrl().isBlank()) {
                    known.add(normalize(alt.getRepoUrl()));
                }
            }
            for (TrendingRelease release : trendingReleaseRepository.findAll()) {
                if (release.getRepoUrl() != null && !release.getRepoUrl().isBlank()) {
                    known.add(normalize(release.getRepoUrl()));
                }
            }
        } catch (Exception e) {
            log.debug("Could not load known repo URLs: {}", e.getMessage());
        }
        return known;
    }

    static String classify(String name, String description, JsonNode topics) {
        String lowerName = name == null ? "" : name.toLowerCase(Locale.ROOT);
        StringBuilder topicBuilder = new StringBuilder();
        if (topics != null && topics.isArray()) {
            topics.forEach(topic -> topicBuilder.append(topic.asText("")).append(' '));
        }
        String topicText = topicBuilder.toString().toLowerCase(Locale.ROOT);
        String headline = lowerName + " " + topicText;
        String fullText = headline + " " + (description == null ? "" : description.toLowerCase(Locale.ROOT));

        // Repository name is the strongest signal, then GitHub topics, then the description.
        String category = classifyText(lowerName);
        if (category == null) {
            category = classifyText(headline);
        }
        if (category == null) {
            category = classifyText(fullText);
        }
        return category != null ? category : "Assistant";
    }

    private static String classifyText(String text) {
        if (containsAny(text, "music", "song", "songs", "melody", "melodies", "lyrics", "vocal", "vocals",
                "singing", "singer", "instrumental", "instrumentals", "beats", "soundtrack", "bgm",
                "text-to-music", "text-to-song")) {
            return "Music";
        }
        if (containsAny(text, "voice", "speech", "tts", "audio", "whisper", "sound")) {
            return "Voice";
        }
        if (containsAny(text, "video", "animation", "avatar", "text-to-video", "lipsync", "lip-sync")) {
            return "Video";
        }
        if (containsAny(text, "image", "diffusion", "stable-diffusion", "photo", "art", "flux", "vision",
                "text-to-image", "image-generation")) {
            return "Image";
        }
        if (containsAny(text, "coding", "code", "developer", "programming", "copilot", "vscode", "ide", "code editor")) {
            return "Coding";
        }
        if (containsAny(text, "presentation", "slides", "deck", "ppt")) {
            return "Presentation";
        }
        if (containsAny(text, "notes", "note-taking", "wiki", "knowledge base", "workspace", "notion", "documentation")) {
            return "Productivity";
        }
        if (containsAny(text, "search", "research", "rag", "retrieval", "browse", "citation", "agent", "mcp")) {
            return "Research";
        }
        return null;
    }

    private static boolean containsAny(String text, String... keywords) {
        for (String keyword : keywords) {
            // Match whole words only so "art" does not match "artificial" or "code" does not match "opencode".
            Pattern pattern = Pattern.compile("(?<![a-z0-9])" + Pattern.quote(keyword) + "(?![a-z0-9])");
            if (pattern.matcher(text).find()) {
                return true;
            }
        }
        return false;
    }

    private static String text(JsonNode node, String field) {
        JsonNode value = node.path(field);
        return value.isTextual() ? value.asText().trim() : null;
    }

    private static String normalize(String url) {
        String normalized = url.trim().toLowerCase(Locale.ROOT);
        if (normalized.endsWith("/")) {
            normalized = normalized.substring(0, normalized.length() - 1);
        }
        if (normalized.endsWith(".git")) {
            normalized = normalized.substring(0, normalized.length() - 4);
        }
        return normalized;
    }

    private static String truncate(String text, int max) {
        String clean = text.replaceAll("\\s+", " ").trim();
        return clean.length() <= max ? clean : clean.substring(0, max - 3) + "...";
    }

    private static int parseHeaderInt(String value, int fallback) {
        if (value == null) {
            return fallback;
        }
        try {
            return Integer.parseInt(value.trim());
        } catch (NumberFormatException e) {
            return fallback;
        }
    }

    private record SearchOutcome(List<JsonNode> items, boolean rateLimited, boolean fallbackQuery, String error) {

        static SearchOutcome success(List<JsonNode> items, int rateRemaining) {
            return new SearchOutcome(items, false, false, null);
        }

        static SearchOutcome failure(String error, int rateRemaining, boolean rateLimited) {
            return failure(error, rateRemaining, rateLimited, false);
        }

        static SearchOutcome failure(String error, int rateRemaining, boolean rateLimited, boolean fallbackQuery) {
            return new SearchOutcome(null, rateLimited, fallbackQuery, error);
        }

        boolean needsFallbackQuery() {
            return fallbackQuery && !rateLimited;
        }
    }
}
