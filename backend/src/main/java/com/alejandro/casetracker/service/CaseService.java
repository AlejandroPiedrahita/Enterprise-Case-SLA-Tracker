package com.alejandro.casetracker.service;

import com.alejandro.casetracker.entity.CaseAuditEntity;
import com.alejandro.casetracker.entity.CaseCommentEntity;
import com.alejandro.casetracker.entity.CaseEntity;
import com.alejandro.casetracker.repository.CaseAuditRepository;
import com.alejandro.casetracker.repository.CaseCommentRepository;
import com.alejandro.casetracker.repository.CaseRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.OffsetDateTime;
import java.time.ZoneOffset;
import java.util.List;
import java.util.UUID;

@Service
public class CaseService {

    private final CaseRepository caseRepository;
    private final CaseAuditRepository auditRepository;
    private final CaseCommentRepository commentRepository;

    public CaseService(
            CaseRepository caseRepository,
            CaseAuditRepository auditRepository,
            CaseCommentRepository commentRepository
    ) {
        this.caseRepository = caseRepository;
        this.auditRepository = auditRepository;
        this.commentRepository = commentRepository;
    }

    public List<CaseEntity> listCases() {
        return caseRepository.findAllByOrderByCreatedAtDesc();
    }

    public List<CaseAuditEntity> getAuditTrail(UUID caseId) {
        return auditRepository.findByCaseIdOrderByCreatedAtDesc(caseId);
    }

    public List<CaseCommentEntity> getComments(UUID caseId) {
        return commentRepository.findByCaseIdOrderByCreatedAtAsc(caseId);
    }

    @Transactional
    public CaseCommentEntity addComment(UUID caseId, String authorName, String authorRole, String message) {
        CaseCommentEntity comment = new CaseCommentEntity();
        comment.setCaseId(caseId);
        comment.setAuthorName(authorName != null && !authorName.isBlank() ? authorName : "Usuario");
        comment.setAuthorRole("STAFF".equalsIgnoreCase(authorRole) ? "STAFF" : "CLIENT");
        comment.setMessage(message);
        comment.setCreatedAt(OffsetDateTime.now(ZoneOffset.UTC));
        return commentRepository.save(comment);
    }

    @Transactional
    public CaseEntity createCase(String title, String description, String priority, String assignedTo, String actor) {
        OffsetDateTime now = OffsetDateTime.now(ZoneOffset.UTC);
        String normalizedPriority = priority != null ? priority.toUpperCase() : "MEDIUM";

        CaseEntity entity = new CaseEntity();
        entity.setCaseCode("CASE-" + (System.currentTimeMillis() % 100000));
        entity.setTitle(title);
        entity.setDescription(description);
        entity.setPriority(normalizedPriority);
        entity.setStatus("OPEN");
        entity.setAssignedTo(assignedTo != null && !assignedTo.isBlank() ? assignedTo : "Unassigned");
        entity.setSlaDueAt(calculateSlaDue(now, normalizedPriority));
        entity.setCreatedAt(now);
        entity.setUpdatedAt(now);

        CaseEntity saved = caseRepository.save(entity);
        recordAudit(saved.getId(), "CREATED", null, "OPEN", actor, "Case created with SLA priority " + normalizedPriority);
        return saved;
    }

    @Transactional
    public CaseEntity updateStatus(UUID caseId, String newStatus, String actor, String notes) {
        CaseEntity entity = caseRepository.findById(caseId)
                .orElseThrow(() -> new IllegalArgumentException("Case not found: " + caseId));

        String oldStatus = entity.getStatus();
        String normalizedStatus = newStatus.toUpperCase();
        entity.setStatus(normalizedStatus);
        entity.setUpdatedAt(OffsetDateTime.now(ZoneOffset.UTC));

        CaseEntity saved = caseRepository.save(entity);
        recordAudit(saved.getId(), "STATUS_CHANGED", oldStatus, normalizedStatus, actor, notes);
        return saved;
    }

    private OffsetDateTime calculateSlaDue(OffsetDateTime start, String priority) {
        return switch (priority) {
            case "CRITICAL" -> start.plusHours(4);
            case "HIGH" -> start.plusHours(24);
            case "LOW" -> start.plusHours(72);
            default -> start.plusHours(48);
        };
    }

    private void recordAudit(UUID caseId, String action, String oldStatus, String newStatus, String actor, String notes) {
        CaseAuditEntity audit = new CaseAuditEntity();
        audit.setCaseId(caseId);
        audit.setAction(action);
        audit.setOldStatus(oldStatus);
        audit.setNewStatus(newStatus);
        audit.setActor(actor != null && !actor.isBlank() ? actor : "system");
        audit.setNotes(notes);
        audit.setCreatedAt(OffsetDateTime.now(ZoneOffset.UTC));
        auditRepository.save(audit);
    }
}
