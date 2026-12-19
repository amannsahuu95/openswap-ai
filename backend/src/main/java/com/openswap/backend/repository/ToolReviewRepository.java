package com.openswap.backend.repository;

import com.openswap.backend.model.ToolReview;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface ToolReviewRepository extends JpaRepository<ToolReview, Long> {

    List<ToolReview> findByPaidToolSlugOrderByCreatedAtDesc(String paidToolSlug);

    long countByPaidToolSlug(String paidToolSlug);
}
