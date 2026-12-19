package com.openswap.backend.repository;

import com.openswap.backend.model.ToolSubmission;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

@Repository
public interface ToolSubmissionRepository extends JpaRepository<ToolSubmission, Long> {
}
