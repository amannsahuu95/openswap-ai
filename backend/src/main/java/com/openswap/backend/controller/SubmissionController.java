package com.openswap.backend.controller;

import com.openswap.backend.dto.ToolSubmissionRequest;
import com.openswap.backend.model.ToolSubmission;
import com.openswap.backend.repository.ToolSubmissionRepository;
import com.openswap.backend.service.AiEnrichmentService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.LinkedHashMap;
import java.util.Map;

@RestController
@RequestMapping("/api")
@CrossOrigin(origins = "*")
@Tag(name = "Submissions", description = "Community submissions of free alternatives, auto-enriched by AI when details are sparse")
public class SubmissionController {

    @Autowired
    private ToolSubmissionRepository toolSubmissionRepository;

    @Autowired
    private AiEnrichmentService aiEnrichmentService;

    @PostMapping({"/submissions", "/tools/submit"})
    @Operation(
            summary = "Submit a free alternative (AI auto-enriched)",
            description = "Stores a community-submitted free open-source alternative. When the submitted description is missing or very short, "
                    + "Gemini (GEMINI_API_KEY) automatically writes a clean description and estimates benchmark quality before saving; "
                    + "if Gemini is unavailable, a deterministic heuristic enrichment is used instead."
    )
    public ResponseEntity<?> submitToolSubmission(@RequestBody ToolSubmissionRequest request) {
        try {
            if (request == null
                    || request.getPaidToolName() == null
                    || request.getAltName() == null
                    || request.getPaidToolName().isBlank()
                    || request.getAltName().isBlank()) {
                return ResponseEntity.badRequest().body(Map.of("error", "Paid tool name and free alternative name are required."));
            }

            AiEnrichmentService.EnrichmentResult enrichment = aiEnrichmentService.enrich(request);

            ToolSubmission submission = new ToolSubmission();
            submission.setPaidToolName(request.getPaidToolName().trim());
            submission.setFreeAlternativeName(request.getAltName().trim());
            submission.setGithubOrWebsiteUrl(request.getRepoUrl());
            submission.setLicenseType(request.getLicense());
            submission.setInstallCommand(request.getInstallCommand());
            submission.setDescription(enrichment.description());
            submission.setQualityEstimate(enrichment.qualityEstimate());
            submission.setEnrichmentSource(enrichment.source());

            toolSubmissionRepository.save(submission);

            Map<String, Object> response = new LinkedHashMap<>();
            response.put("message", "Tool submission received successfully!");
            response.put("submissionId", submission.getId());
            response.put("aiEnriched", "gemini".equals(enrichment.source()));
            response.put("enrichmentSource", enrichment.source());
            response.put("qualityEstimate", enrichment.qualityEstimate());
            response.put("category", enrichment.category());
            response.put("description", enrichment.description());
            return ResponseEntity.ok(response);
        } catch (Exception e) {
            return ResponseEntity.internalServerError().body(Map.of("error", e.getMessage()));
        }
    }
}
