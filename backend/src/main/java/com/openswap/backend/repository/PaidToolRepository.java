package com.openswap.backend.repository;

import com.openswap.backend.model.PaidTool;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface PaidToolRepository extends JpaRepository<PaidTool, Long> {

    Optional<PaidTool> findBySlug(String slug);

    @Query("SELECT DISTINCT t FROM PaidTool t LEFT JOIN t.freeAlternatives f WHERE " +
           "LOWER(t.name) LIKE LOWER(CONCAT('%', :query, '%')) OR " +
           "LOWER(t.category) LIKE LOWER(CONCAT('%', :query, '%')) OR " +
           "LOWER(t.description) LIKE LOWER(CONCAT('%', :query, '%')) OR " +
           "LOWER(f.name) LIKE LOWER(CONCAT('%', :query, '%')) OR " +
           "LOWER(f.description) LIKE LOWER(CONCAT('%', :query, '%'))")
    List<PaidTool> searchTools(@Param("query") String query);
}
