package com.openswap.backend.controller;

import com.openswap.backend.model.TrendingRelease;
import com.openswap.backend.repository.TrendingReleaseRepository;
import com.openswap.backend.service.TrendingDiscoveryService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/tools")
@CrossOrigin(origins = "*")
@Tag(name = "Trending Discovery", description = "Auto-discovered trending open-source AI repositories from GitHub")
public class TrendingController {

    @Autowired
    private TrendingReleaseRepository trendingReleaseRepository;

    @Autowired
    private TrendingDiscoveryService trendingDiscoveryService;

    @GetMapping("/trending")
    @Operation(summary = "List live auto-discovered releases", description = "Returns the most recently auto-discovered trending open-source AI repositories, newest first.")
    public List<TrendingRelease> getTrendingReleases() {
        return trendingReleaseRepository.findTop12ByOrderByDiscoveredDateDescIdDesc();
    }

    @PostMapping("/discover")
    @Operation(summary = "Run trending discovery now", description = "Queries GitHub's public repository search API for recently updated AI projects with more than 2,000 stars and saves up to six new discoveries. Scheduled automatically on startup and every 12 hours; this endpoint triggers the same job on demand.")
    public ResponseEntity<Map<String, Object>> discoverTrending() {
        return ResponseEntity.ok(trendingDiscoveryService.discoverTrending());
    }
}
