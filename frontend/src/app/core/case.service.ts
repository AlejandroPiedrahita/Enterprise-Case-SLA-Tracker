import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import type { CaseAudit, CaseComment, CasePriority, CaseStatus, SlaCase, StaffMember, UserRole } from './case.models';

@Injectable({ providedIn: 'root' })
export class CaseService {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = 'http://localhost:8080/api';

  getHealth(): Observable<{ status: string; service: string }> {
    return this.http.get<{ status: string; service: string }>(`${this.baseUrl}/health`);
  }

  getAssignableStaff(): Observable<StaffMember[]> {
    return this.http.get<StaffMember[]>(`${this.baseUrl}/staff/assignable`);
  }

  getCases(): Observable<SlaCase[]> {
    return this.http.get<SlaCase[]>(`${this.baseUrl}/cases`);
  }

  getAuditTrail(caseId: string): Observable<CaseAudit[]> {
    return this.http.get<CaseAudit[]>(`${this.baseUrl}/cases/${caseId}/audit`);
  }

  createCase(payload: {
    title: string;
    description: string;
    priority: CasePriority;
    assignedTo: string;
    actor: string;
  }): Observable<SlaCase> {
    return this.http.post<SlaCase>(`${this.baseUrl}/cases`, payload);
  }

  updateStatus(
    caseId: string,
    payload: { status: CaseStatus; actor: string; notes: string }
  ): Observable<SlaCase> {
    return this.http.patch<SlaCase>(`${this.baseUrl}/cases/${caseId}/status`, payload);
  }

  getComments(caseId: string): Observable<CaseComment[]> {
    return this.http.get<CaseComment[]>(`${this.baseUrl}/cases/${caseId}/comments`);
  }

  addComment(
    caseId: string,
    payload: { authorName: string; authorRole: UserRole; message: string }
  ): Observable<CaseComment> {
    return this.http.post<CaseComment>(`${this.baseUrl}/cases/${caseId}/comments`, payload);
  }
}
