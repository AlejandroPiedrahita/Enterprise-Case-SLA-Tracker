package com.alejandro.casetracker.repository;

import com.alejandro.casetracker.entity.CaseCommentEntity;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;
import java.util.UUID;

public interface CaseCommentRepository extends JpaRepository<CaseCommentEntity, Long> {
    List<CaseCommentEntity> findByCaseIdOrderByCreatedAtAsc(UUID caseId);
}
