package com.openswap.backend.controller;

import com.openswap.backend.dto.ToolReviewRequest;
import com.openswap.backend.model.FreeAlternative;
import com.openswap.backend.model.PaidTool;
import com.openswap.backend.model.ToolReview;
import com.openswap.backend.repository.FreeAlternativeRepository;
import com.openswap.backend.repository.PaidToolRepository;
import com.openswap.backend.repository.ToolReviewRepository;
import com.openswap.backend.service.GitHubSyncService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.Comparator;
import java.util.List;
import java.util.Map;
import java.util.Optional;

@RestController
@RequestMapping("/api")
@CrossOrigin(origins = "*")
@Tag(name = "Tools & Alternatives", description = "Browse paid AI tools and their free, open-source alternatives")
public class ToolController {

    @Autowired
    private PaidToolRepository paidToolRepository;

    @Autowired
    private FreeAlternativeRepository freeAlternativeRepository;

    @Autowired
    private GitHubSyncService gitHubSyncService;

    @Autowired
    private ToolReviewRepository toolReviewRepository;

    @GetMapping("/tools")
    @Operation(summary = "List all paid AI tools", description = "Returns every paid AI tool with its free open-source alternatives sorted by upvotes (highest first).")
    public List<PaidTool> getAllTools() {
        List<PaidTool> tools = paidToolRepository.findAll();
        for (PaidTool tool : tools) {
            if (tool.getFreeAlternatives() != null) {
                tool.getFreeAlternatives().sort(Comparator.comparing(FreeAlternative::getUpvotes, Comparator.nullsLast(Comparator.reverseOrder())));
            }
        }
        return tools;
    }

    @GetMapping("/tools/search")
    @Operation(summary = "Search paid AI tools", description = "Matches the query against paid tool names, categories, and free-alternative names/descriptions.")
    public List<PaidTool> searchTools(@RequestParam("q") String query) {
        List<PaidTool> tools;
        if (query == null || query.trim().isEmpty()) {
            tools = paidToolRepository.findAll();
        } else {
            tools = paidToolRepository.searchTools(query.trim());
        }
        for (PaidTool tool : tools) {
            if (tool.getFreeAlternatives() != null) {
                tool.getFreeAlternatives().sort(Comparator.comparing(FreeAlternative::getUpvotes, Comparator.nullsLast(Comparator.reverseOrder())));
            }
        }
        return tools;
    }

    @GetMapping("/tools/{slug}")
    @Operation(summary = "Get a paid tool by slug", description = "Returns a single paid AI tool with its free alternatives, or 404 when the slug is unknown.")
    public ResponseEntity<PaidTool> getToolBySlug(@PathVariable("slug") String slug) {
        Optional<PaidTool> toolOpt = paidToolRepository.findBySlug(slug);
        if (toolOpt.isPresent()) {
            PaidTool tool = toolOpt.get();
            if (tool.getFreeAlternatives() != null) {
                tool.getFreeAlternatives().sort(Comparator.comparing(FreeAlternative::getUpvotes, Comparator.nullsLast(Comparator.reverseOrder())));
            }
            return ResponseEntity.ok(tool);
        }
        return ResponseEntity.notFound().build();
    }

    @GetMapping("/tools/{slug}/reviews")
    @Operation(summary = "List community tips for a paid tool", description = "Returns community-submitted tips and real-world reviews for a paid AI tool, newest first.")
    public ResponseEntity<?> getToolReviews(@PathVariable("slug") String slug) {
        if (paidToolRepository.findBySlug(slug).isEmpty()) {
            return ResponseEntity.notFound().build();
        }
        return ResponseEntity.ok(toolReviewRepository.findByPaidToolSlugOrderByCreatedAtDesc(slug));
    }

    @PostMapping("/tools/{slug}/reviews")
    @Operation(summary = "Post a community tip", description = "Adds a community tip or review for a paid AI tool. Requires a non-blank author name and tip text.")
    public ResponseEntity<?> addToolReview(@PathVariable("slug") String slug, @RequestBody ToolReviewRequest request) {
        if (paidToolRepository.findBySlug(slug).isEmpty()) {
            return ResponseEntity.notFound().build();
        }
        String authorName = trimToLength(request != null ? request.getAuthorName() : null, 80);
        String hardwareTag = trimToLength(request != null ? request.getHardwareTag() : null, 80);
        String tipText = trimToLength(request != null ? request.getTipText() : null, 2000);
        if (authorName == null || authorName.isEmpty() || tipText == null || tipText.isEmpty()) {
            return ResponseEntity.badRequest().body(Map.of("error", "authorName and tipText are required"));
        }
        ToolReview review = new ToolReview(slug, authorName, hardwareTag, tipText);
        return ResponseEntity.ok(toolReviewRepository.save(review));
    }

    @PostMapping("/alternatives/{id}/report")
    @Operation(summary = "Report an outdated or broken alternative", description = "Flags a free alternative for review by incrementing its report counter. Once three reports accumulate, the UI shows an 'Under Review' badge.")
    public ResponseEntity<?> reportAlternative(@PathVariable("id") Long id) {
        Optional<FreeAlternative> altOpt = freeAlternativeRepository.findById(id);
        if (altOpt.isPresent()) {
            FreeAlternative alt = altOpt.get();
            alt.setReportCount(alt.getReportCount() == null ? 1 : alt.getReportCount() + 1);
            freeAlternativeRepository.save(alt);
            return ResponseEntity.ok(Map.of("id", alt.getId(), "reportCount", alt.getReportCount()));
        }
        return ResponseEntity.notFound().build();
    }

    @PostMapping("/alternatives/{id}/upvote")
    @Operation(summary = "Upvote a free alternative", description = "Increments the upvote counter for a free alternative and returns its new total.")
    public ResponseEntity<?> upvoteAlternative(@PathVariable("id") Long id) {
        Optional<FreeAlternative> altOpt = freeAlternativeRepository.findById(id);
        if (altOpt.isPresent()) {
            FreeAlternative alt = altOpt.get();
            alt.setUpvotes(alt.getUpvotes() == null ? 1 : alt.getUpvotes() + 1);
            freeAlternativeRepository.save(alt);
            return ResponseEntity.ok(Map.of("id", alt.getId(), "upvotes", alt.getUpvotes()));
        }
        return ResponseEntity.notFound().build();
    }

    @PostMapping("/tools/sync-github")
    @Operation(summary = "Sync live GitHub repo stats", description = "Fetches current star counts and last-updated dates from GitHub's public API for every free alternative backed by a GitHub repository, then persists the refreshed values. Safe to call repeatedly; handles GitHub rate limits gracefully and stops early when the limit is exhausted.")
    public ResponseEntity<Map<String, Object>> syncGithubStats() {
        Map<String, Object> result = gitHubSyncService.syncAll();
        return ResponseEntity.ok(result);
    }

    @GetMapping("/tools/sync-status")
    @Operation(summary = "Get latest GitHub sync status", description = "Returns the timestamp of the most recent successful GitHub sync along with counters and rate-limit details from the last run.")
    public ResponseEntity<Map<String, Object>> getGithubSyncStatus() {
        return ResponseEntity.ok(gitHubSyncService.getSyncStatus());
    }

    private static String trimToLength(String value, int maxLength) {
        if (value == null) {
            return null;
        }
        String trimmed = value.trim();
        return trimmed.length() > maxLength ? trimmed.substring(0, maxLength) : trimmed;
    }
}
