package com.alejandro.casetracker.repository;

import com.alejandro.casetracker.entity.CaseAuditEntity;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;
import java.util.UUID;

public interface CaseAuditRepository extends JpaRepository<CaseAuditEntity, Long> {
    List<CaseAuditEntity> findByCaseIdOrderByCreatedAtDesc(UUID caseId);
}
