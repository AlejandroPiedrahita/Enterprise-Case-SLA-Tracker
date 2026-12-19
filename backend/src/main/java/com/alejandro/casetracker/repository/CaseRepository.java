package com.alejandro.casetracker.repository;

import com.alejandro.casetracker.entity.CaseEntity;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;
import java.util.UUID;

public interface CaseRepository extends JpaRepository<CaseEntity, UUID> {
    List<CaseEntity> findAllByOrderByCreatedAtDesc();
}
