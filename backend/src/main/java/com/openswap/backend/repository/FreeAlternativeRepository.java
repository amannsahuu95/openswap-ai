package com.openswap.backend.repository;

import com.openswap.backend.model.FreeAlternative;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

@Repository
public interface FreeAlternativeRepository extends JpaRepository<FreeAlternative, Long> {
}
