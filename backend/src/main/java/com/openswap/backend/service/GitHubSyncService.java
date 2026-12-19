package com.openswap.backend.service;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.openswap.backend.model.FreeAlternative;
import com.openswap.backend.repository.FreeAlternativeRepository;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpHeaders;
import org.springframework.http.ResponseEntity;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Service;
import org.springframework.web.client.RestClient;
import org.springframework.web.client.RestClientResponseException;

import java.time.Instant;
import java.util.HashMap;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.concurrent.atomic.AtomicBoolean;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

/**
 * Keeps seeded GitHub star counts and last-updated dates fresh by calling GitHub's
 * public REST API. Runs on a schedule (after startup, then every few hours) and can
 * also be triggered manually via POST /api/tools/sync-github.
 */
@Service
public class GitHubSyncService {

    private static final Logger log = LoggerFactory.getLogger(GitHubSyncService.class);

    private static final Pattern GITHUB_REPO_PATTERN = Pattern.compile(
            "^https?://(?:www\\.)?github\\.com/([^/\\s]+)/([^/#?\\s]+?)(?:\\.git)?/?$",
            Pattern.CASE_INSENSITIVE
    );

    private final FreeAlternativeRepository freeAlternativeRepository;
    private final RestClient restClient;
    private final ObjectMapper objectMapper;
    private final String token;

    private final AtomicBoolean running = new AtomicBoolean(false);
    private final Object statusLock = new Object();
    private Map<String, Object> lastStatus = new LinkedHashMap<>();
    private volatile String lastSyncedAt = null;

    public GitHubSyncService(FreeAlternativeRepository freeAlternativeRepository,
                             ObjectMapper objectMapper,
                             @Value("${github.api.token:}") String token) {
        this.freeAlternativeRepository = freeAlternativeRepository;
        this.objectMapper = objectMapper;
        this.token = token == null ? "" : token.trim();
        this.restClient = RestClient.builder()
                .baseUrl("https://api.github.com")
                .defaultHeader(HttpHeaders.ACCEPT, "application/vnd.github+json")
                .defaultHeader(HttpHeaders.USER_AGENT, "OpenSwap-AI-GitHub-Sync")
                .defaultHeader("X-GitHub-Api-Version", "2022-11-28")
                .build();
    }

    /**
     * Scheduled auto-sync: waits a short delay after boot, then refreshes every 6 hours.
     */
    @Scheduled(
            initialDelayString = "${openswap.github.sync.initial-delay-ms:15000}",
            fixedDelayString = "${openswap.github.sync.interval-ms:21600000}"
    )
    public void scheduledGitHubSync() {
        try {
            Map<String, Object> result = syncAll();
            log.info("Scheduled GitHub sync complete — {}", result.get("message"));
        } catch (Exception e) {
            log.warn("Scheduled GitHub sync failed: {}", e.getMessage());
        }
    }

    /**
     * Fetches live star counts and last-updated dates for every free alternative whose
     * repoUrl points at a GitHub repository, then persists the refreshed stats.
     */
    public Map<String, Object> syncAll() {
        if (!running.compareAndSet(false, true)) {
            Map<String, Object> busy = getSyncStatus();
            busy.put("message", "A GitHub sync is already in progress. Please wait a moment.");
            return busy;
        }

        long startMs = System.currentTimeMillis();
        String attemptAt = Instant.now().toString();
        List<FreeAlternative> alternatives;
        try {
            alternatives = freeAlternativeRepository.findAll();
        } catch (Exception e) {
            running.set(false);
            log.warn("Could not read free alternatives for GitHub sync: {}", e.getMessage());
            Map<String, Object> failure = baseResult(attemptAt, startMs);
            failure.put("message", "Could not load free alternatives from the database.");
            synchronized (statusLock) {
                lastStatus = new LinkedHashMap<>(failure);
            }
            return failure;
        }

        int synced = 0;
        int failed = 0;
        int skippedNonGithub = 0;
        int githubLinked = 0;
        int requests = 0;
        int rateRemaining = -1;
        boolean rateLimited = false;
        String lastError = null;

        Map<String, RepoStats> cache = new HashMap<>();

        try {
            for (FreeAlternative alt : alternatives) {
                RepoRef ref = parseRepoUrl(alt.getRepoUrl());
                if (ref == null) {
                    skippedNonGithub++;
                    continue;
                }
                githubLinked++;
                String key = (ref.owner + "/" + ref.repo).toLowerCase(Locale.ROOT);
                RepoStats stats = cache.get(key);

                if (stats == null) {
                    if (rateRemaining == 0) {
                        // Previous response used the final request allowed by GitHub
                        rateLimited = true;
                        continue;
                    }
                    FetchOutcome outcome = fetchRepository(ref);
                    requests++;
                    if (outcome.rateRemaining >= 0) {
                        rateRemaining = outcome.rateRemaining;
                    }
                    if (outcome.rateLimited) {
                        rateLimited = true;
                        lastError = "GitHub API rate limit reached";
                        log.warn("GitHub API rate limit reached while syncing {}/{}", ref.owner, ref.repo);
                        continue;
                    }
                    if (outcome.stats == null) {
                        failed++;
                        lastError = outcome.error;
                        cache.put(key, RepoStats.failed());
                        log.debug("GitHub sync failed for {}/{}: {}", ref.owner, ref.repo, outcome.error);
                        continue;
                    }
                    stats = outcome.stats;
                    cache.put(key, stats);
                }

                if (stats.failed) {
                    failed++;
                    continue;
                }

                alt.setStars(formatStars(stats.stars));
                if (stats.lastUpdated != null && !stats.lastUpdated.isBlank()) {
                    alt.setLastUpdated(stats.lastUpdated);
                }
                alt.setLastSyncedAt(Instant.now().toString());
                try {
                    freeAlternativeRepository.save(alt);
                    synced++;
                } catch (Exception e) {
                    failed++;
                    lastError = e.getMessage();
                    log.warn("Could not save synced GitHub stats for {}: {}", alt.getName(), e.getMessage());
                }
            }
        } finally {
            running.set(false);
        }

        boolean anySuccess = synced > 0;
        if (anySuccess) {
            lastSyncedAt = Instant.now().toString();
        }

        String message;
        if (rateLimited) {
            message = String.format(
                    "GitHub API rate limit reached — synced %d of %d GitHub-linked swaps before stopping. Set GITHUB_TOKEN for a higher limit or try again later.",
                    synced, githubLinked
            );
        } else if (failed > 0 && synced == 0) {
            message = String.format(
                    "GitHub sync failed for all %d GitHub-linked swaps%s. Showing seeded star counts for now.",
                    failed, lastError != null ? " (" + lastError + ")" : ""
            );
        } else if (failed > 0) {
            message = String.format(
                    "Synced %d of %d GitHub-linked swaps from GitHub (%d repo%s fetched, %d failed, %d non-GitHub skipped).",
                    synced, githubLinked, requests, requests == 1 ? "" : "s", failed, skippedNonGithub
            );
        } else {
            message = String.format(
                    "Synced %d GitHub-linked swaps from GitHub (%d live repo%s fetched, %d non-GitHub skipped).",
                    synced, requests, requests == 1 ? "" : "s", skippedNonGithub
            );
        }

        Map<String, Object> result = new LinkedHashMap<>();
        result.put("message", message);
        result.put("synced", synced);
        result.put("failed", failed);
        result.put("skipped", skippedNonGithub);
        result.put("totalAlternatives", alternatives.size());
        result.put("githubLinked", githubLinked);
        result.put("uniqueReposFetched", requests);
        result.put("rateLimited", rateLimited);
        result.put("rateLimitRemaining", rateRemaining);
        result.put("lastSyncedAt", lastSyncedAt);
        result.put("lastAttemptAt", attemptAt);
        result.put("durationMs", System.currentTimeMillis() - startMs);
        result.put("inProgress", false);

        synchronized (statusLock) {
            lastStatus = new LinkedHashMap<>(result);
        }

        log.info("GitHub sync finished: synced={}, failed={}, skippedNonGithub={}, requests={}, rateLimited={}, durationMs={}",
                synced, failed, skippedNonGithub, requests, rateLimited, result.get("durationMs"));
        return result;
    }

    /**
     * Latest sync status for the UI's "Live Synced" badge.
     */
    public Map<String, Object> getSyncStatus() {
        Map<String, Object> status = new LinkedHashMap<>();
        synchronized (statusLock) {
            status.putAll(lastStatus);
        }
        if (status.isEmpty()) {
            status.put("message", "GitHub stats have not been synced yet. Press \"Sync Latest Stats\" to fetch live stars.");
            status.put("synced", 0);
            status.put("failed", 0);
            status.put("skipped", 0);
            status.put("rateLimited", false);
            status.put("lastSyncedAt", null);
            status.put("lastAttemptAt", null);
            status.put("durationMs", 0);
        }
        status.put("lastSyncedAt", lastSyncedAt);
        status.put("inProgress", running.get());
        return status;
    }

    private Map<String, Object> baseResult(String attemptAt, long startMs) {
        Map<String, Object> result = new LinkedHashMap<>();
        result.put("message", "");
        result.put("synced", 0);
        result.put("failed", 0);
        result.put("skipped", 0);
        result.put("totalAlternatives", 0);
        result.put("githubLinked", 0);
        result.put("uniqueReposFetched", 0);
        result.put("rateLimited", false);
        result.put("rateLimitRemaining", -1);
        result.put("lastSyncedAt", lastSyncedAt);
        result.put("lastAttemptAt", attemptAt);
        result.put("durationMs", System.currentTimeMillis() - startMs);
        result.put("inProgress", false);
        return result;
    }

    private FetchOutcome fetchRepository(RepoRef ref) {
        try {
            RestClient.RequestHeadersSpec<?> spec = restClient.get()
                    .uri("/repos/{owner}/{repo}", ref.owner, ref.repo);
            if (!token.isEmpty()) {
                spec = spec.header(HttpHeaders.AUTHORIZATION, "Bearer " + token);
            }
            ResponseEntity<String> response = spec.retrieve().toEntity(String.class);
            int remaining = parseHeaderInt(
                    response.getHeaders().getFirst("X-RateLimit-Remaining"), -1
            );
            String body = response.getBody();
            if (body == null || body.isBlank()) {
                return FetchOutcome.failure("Empty response from GitHub", remaining);
            }
            JsonNode root = objectMapper.readTree(body);
            long stars = root.path("stargazers_count").asLong(-1);
            if (stars < 0) {
                return FetchOutcome.failure("Missing stargazers_count in GitHub response", remaining);
            }
            String pushedAt = root.path("pushed_at").asText("");
            String updatedAt = root.path("updated_at").asText("");
            String lastUpdated = toDateString(!pushedAt.isBlank() ? pushedAt : updatedAt);
            return FetchOutcome.success(new RepoStats(stars, lastUpdated, false), remaining);
        } catch (RestClientResponseException ex) {
            int status = ex.getStatusCode().value();
            HttpHeaders headers = ex.getResponseHeaders();
            int remaining = headers != null
                    ? parseHeaderInt(headers.getFirst("X-RateLimit-Remaining"), -1)
                    : -1;
            String body = ex.getResponseBodyAsString();
            String lowerBody = body == null ? "" : body.toLowerCase(Locale.ROOT);
            boolean rateLimited = status == 429
                    || (status == 403 && (remaining == 0 || lowerBody.contains("rate limit")));
            if (rateLimited) {
                return FetchOutcome.rateLimited(remaining);
            }
            return FetchOutcome.failure("HTTP " + status + " " + ex.getStatusText(), remaining);
        } catch (Exception ex) {
            String msg = ex.getMessage() != null ? ex.getMessage() : ex.getClass().getSimpleName();
            return FetchOutcome.failure(msg, -1);
        }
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

    private static String toDateString(String isoTimestamp) {
        if (isoTimestamp == null || isoTimestamp.isBlank()) {
            return null;
        }
        String trimmed = isoTimestamp.trim();
        return trimmed.length() >= 10 ? trimmed.substring(0, 10) : trimmed;
    }

    static RepoRef parseRepoUrl(String repoUrl) {
        if (repoUrl == null || repoUrl.isBlank()) {
            return null;
        }
        Matcher matcher = GITHUB_REPO_PATTERN.matcher(repoUrl.trim());
        if (!matcher.matches()) {
            return null;
        }
        String owner = matcher.group(1);
        String repo = matcher.group(2);
        if (repo.endsWith(".git")) {
            repo = repo.substring(0, repo.length() - 4);
        }
        if (owner.isBlank() || repo.isBlank()) {
            return null;
        }
        return new RepoRef(owner, repo);
    }

    static String formatStars(long count) {
        if (count < 0) {
            return "0";
        }
        if (count < 1000) {
            return String.valueOf(count);
        }
        if (count < 1_000_000L) {
            return trimOneDecimal(count / 1000.0) + "k";
        }
        return trimOneDecimal(count / 1_000_000.0) + "M";
    }

    private static String trimOneDecimal(double value) {
        String formatted = String.format(Locale.US, "%.1f", value);
        return formatted.endsWith(".0") ? formatted.substring(0, formatted.length() - 2) : formatted;
    }

    static final class RepoRef {
        final String owner;
        final String repo;

        RepoRef(String owner, String repo) {
            this.owner = owner;
            this.repo = repo;
        }
    }

    private static final class RepoStats {
        final long stars;
        final String lastUpdated;
        final boolean failed;

        RepoStats(long stars, String lastUpdated, boolean failed) {
            this.stars = stars;
            this.lastUpdated = lastUpdated;
            this.failed = failed;
        }

        static RepoStats failed() {
            return new RepoStats(0, null, true);
        }
    }

    private static final class FetchOutcome {
        final RepoStats stats;
        final int rateRemaining;
        final boolean rateLimited;
        final String error;

        private FetchOutcome(RepoStats stats, int rateRemaining, boolean rateLimited, String error) {
            this.stats = stats;
            this.rateRemaining = rateRemaining;
            this.rateLimited = rateLimited;
            this.error = error;
        }

        static FetchOutcome success(RepoStats stats, int rateRemaining) {
            return new FetchOutcome(stats, rateRemaining, false, null);
        }

        static FetchOutcome rateLimited(int rateRemaining) {
            return new FetchOutcome(null, rateRemaining, true, "Rate limited");
        }

        static FetchOutcome failure(String error, int rateRemaining) {
            return new FetchOutcome(null, rateRemaining, false, error);
        }
    }
}
