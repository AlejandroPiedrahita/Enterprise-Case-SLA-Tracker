package com.alejandro.casetracker.controller;

import com.alejandro.casetracker.entity.CaseAuditEntity;
import com.alejandro.casetracker.entity.CaseCommentEntity;
import com.alejandro.casetracker.entity.CaseEntity;
import com.alejandro.casetracker.service.CaseService;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;
import java.util.UUID;

@RestController
@RequestMapping("/api")
@CrossOrigin(origins = "*")
public class CaseController {

    private final CaseService caseService;

    public CaseController(CaseService caseService) {
        this.caseService = caseService;
    }

    @GetMapping("/health")
    public Map<String, String> health() {
        return Map.of("status", "ok", "service", "enterprise-case-sla-backend");
    }

    @GetMapping("/cases")
    public List<CaseEntity> listCases() {
        return caseService.listCases();
    }

    @GetMapping("/cases/{id}/audit")
    public List<CaseAuditEntity> getAudit(@PathVariable UUID id) {
        return caseService.getAuditTrail(id);
    }

    @GetMapping("/cases/{id}/comments")
    public List<CaseCommentEntity> getComments(@PathVariable UUID id) {
        return caseService.getComments(id);
    }

    @PostMapping("/cases/{id}/comments")
    @ResponseStatus(HttpStatus.CREATED)
    public CaseCommentEntity addComment(@PathVariable UUID id, @RequestBody Map<String, String> body) {
        return caseService.addComment(
                id,
                body.get("authorName"),
                body.get("authorRole"),
                body.get("message")
        );
    }

    @PostMapping("/cases")
    @ResponseStatus(HttpStatus.CREATED)
    public CaseEntity createCase(@RequestBody Map<String, String> body) {
        return caseService.createCase(
                body.get("title"),
                body.get("description"),
                body.get("priority"),
                body.get("assignedTo"),
                body.getOrDefault("actor", "Luis Alejandro")
        );
    }

    @PatchMapping("/cases/{id}/status")
    public CaseEntity updateStatus(@PathVariable UUID id, @RequestBody Map<String, String> body) {
        return caseService.updateStatus(
                id,
                body.get("status"),
                body.getOrDefault("actor", "Luis Alejandro"),
                body.get("notes")
        );
    }
}
