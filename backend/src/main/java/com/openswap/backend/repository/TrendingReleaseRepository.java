package com.openswap.backend.repository;

import com.openswap.backend.model.TrendingRelease;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface TrendingReleaseRepository extends JpaRepository<TrendingRelease, Long> {

    boolean existsByRepoUrl(String repoUrl);

    List<TrendingRelease> findTop12ByOrderByDiscoveredDateDescIdDesc();

    Optional<TrendingRelease> findTopByOrderByDiscoveredDateDesc();
}
