import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { CaseService } from './core/case.service';
import type { CaseAttachment, CaseAudit, CaseComment, CasePriority, CaseStatus, SlaCase, StaffMember, UserRole, UserSession } from './core/case.models';

@Component({
  selector: 'app-root',
  imports: [CommonModule, FormsModule],
  templateUrl: './app.html',
  styleUrl: './app.css',
})
export class App implements OnInit {
  private readonly caseService = inject(CaseService);

  readonly backendStatus = signal<'checking' | 'connected' | 'demo'>('checking');
  readonly currentUser = signal<UserSession | null>(null);
  readonly cases = signal<SlaCase[]>([]);
  readonly selectedCase = signal<SlaCase | null>(null);
  readonly isModalOpen = signal(false);
  readonly modalTab = signal<'comments' | 'audit'>('comments');
  readonly auditTrail = signal<CaseAudit[]>([]);
  readonly comments = signal<CaseComment[]>([]);
  readonly assignableStaff = signal<StaffMember[]>(
    [
      { id: 1, fullName: 'Luis Alejandro Piedrahita', roleTitle: 'Desarrollador Full-Stack' },
      { id: 2, fullName: 'Carlos Mendoza', roleTitle: 'Atención al Cliente' },
      { id: 3, fullName: 'Sofía Ramírez', roleTitle: 'Desarrollador Backend' },
      { id: 4, fullName: 'Laura Gómez', roleTitle: 'Soporte y Atención' },
      { id: 5, fullName: 'Marta Lucía', roleTitle: 'Contabilidad' },
      { id: 6, fullName: 'Jorge Pérez', roleTitle: 'Recursos Humanos' },
      { id: 7, fullName: 'Camila Díaz', roleTitle: 'Marketing' },
    ].filter((s) => /atenci[oó]n|desarrollador/i.test(s.roleTitle))
  );
  private readonly auditMap = new Map<string, CaseAudit[]>();

  loginName = '';
  loginEmail = '';
  loginRole: UserRole = 'CLIENT';

  newTitle = '';
  newDescription = '';
  newPriority: CasePriority = 'HIGH';
  newAssignedTo = 'Luis Alejandro';
  newComment = '';
  newAttachments: CaseAttachment[] = [];

  readonly kpis = computed(() => {
    const list = this.cases();
    const now = Date.now();
    let onTrack = 0;
    let atRisk = 0;
    let breached = 0;

    for (const c of list) {
      if (c.status === 'RESOLVED' || c.status === 'CLOSED') {
        onTrack++;
        continue;
      }
      const diffHours = (new Date(c.slaDueAt).getTime() - now) / 36e5;
      if (diffHours < 0) breached++;
      else if (diffHours <= 4) atRisk++;
      else onTrack++;
    }

    return { total: list.length, onTrack, atRisk, breached };
  });

  ngOnInit(): void {
    this.loadCases();
  }

  login(): void {
    if (!this.loginName.trim() || !this.loginEmail.trim()) return;
    this.currentUser.set({
      name: this.loginName.trim(),
      email: this.loginEmail.trim(),
      role: this.loginRole,
    });
  }

  quickLogin(role: UserRole): void {
    if (role === 'CLIENT') {
      this.currentUser.set({ name: 'Ana Torres (Cliente)', email: 'ana.torres@empresa.com', role: 'CLIENT' });
    } else {
      this.currentUser.set({ name: 'Luis Alejandro (Soporte)', email: 'luis@soporte.dev', role: 'STAFF' });
    }
  }

  logout(): void {
    this.currentUser.set(null);
  }

  loadCases(): void {
    this.caseService.getHealth().subscribe({
      next: () => {
        this.backendStatus.set('connected');
        this.caseService.getCases().subscribe({
          next: (list) => {
            this.cases.set(list);
            if (list.length > 0 && !this.selectedCase()) {
              this.selectCase(list[0]);
            }
          },
        });
      },
      error: () => {
        this.backendStatus.set('demo');
      },
    });
  }

  openCaseModal(c: SlaCase): void {
    this.selectCase(c);
    this.isModalOpen.set(true);
  }

  closeCaseModal(): void {
    this.isModalOpen.set(false);
  }

  selectCase(c: SlaCase): void {
    this.selectedCase.set(c);
    if (this.backendStatus() === 'connected') {
      this.caseService.getAuditTrail(c.id).subscribe({
        next: (list) => this.auditTrail.set(list),
      });
      this.caseService.getComments(c.id).subscribe({
        next: (list) => this.comments.set(list),
      });
    } else {
      this.auditTrail.set([]);
      const stored = this.loadLocalComments(c.id);
      this.comments.set(stored);
    }
  }

  onFilesSelected(event: Event): void {
    const input = event.target as HTMLInputElement;
    const files = input.files;
    if (!files) return;
    const list: CaseAttachment[] = [];
    for (let i = 0; i < files.length; i++) {
      const f = files[i];
      list.push({ name: f.name, size: f.size, type: f.type || 'application/octet-stream' });
    }
    this.newAttachments = [...this.newAttachments, ...list];
    input.value = '';
  }

  removeAttachment(index: number): void {
    this.newAttachments = this.newAttachments.filter((_, i) => i !== index);
  }

  createCase(): void {
    const user = this.currentUser();
    if (!user || !this.newTitle.trim()) return;

    if (this.backendStatus() === 'connected') {
      this.caseService
        .createCase({
          title: this.newTitle.trim(),
          description: this.newDescription.trim(),
          priority: this.newPriority,
          assignedTo: this.newAssignedTo.trim() || 'Soporte Nivel 1',
          actor: user.name,
        })
        .subscribe({
          next: (created) => {
            this.cases.update((prev) => [created, ...prev]);
            this.selectCase(created);
            this.newTitle = '';
            this.newDescription = '';
          },
        });
    } else {
      const now = new Date();
      const created: SlaCase = {
        id: String(Date.now()),
        caseCode: `CASE-${Math.floor(10000 + Math.random() * 90000)}`,
        title: this.newTitle.trim(),
        description: this.newDescription.trim(),
        priority: 'MEDIUM',
        status: 'OPEN',
        assignedTo: 'Pendiente de Triage',
        slaDueAt: new Date(now.getTime() + 48 * 36e5).toISOString(),
        createdAt: now.toISOString(),
        updatedAt: now.toISOString(),
        attachments: [...this.newAttachments],
      };
      this.cases.update((prev) => [created, ...prev]);
      this.saveLocalAudit(created.id, [
        {
          id: Date.now(),
          caseId: created.id,
          action: 'CREATED',
          oldStatus: null,
          newStatus: 'OPEN',
          actor: user.name,
          notes: 'Caso creado por el cliente (SLA inicial MEDIUM 48h)',
          createdAt: created.createdAt,
        },
      ]);
      this.selectCase(created);
      this.newTitle = '';
      this.newDescription = '';
      this.newAttachments = [];
    }
  }

  changeStatus(c: SlaCase, event: Event): void {
    const user = this.currentUser();
    if (!user || user.role !== 'STAFF') return;

    const newStatus = (event.target as HTMLSelectElement).value as CaseStatus;
    if (this.backendStatus() === 'connected') {
      this.caseService
        .updateStatus(c.id, {
          status: newStatus,
          actor: user.name,
          notes: `Estado actualizado a ${newStatus}`,
        })
        .subscribe({
          next: (updated) => {
            this.cases.update((prev) => prev.map((item) => (item.id === updated.id ? updated : item)));
            this.selectCase(updated);
          },
        });
    } else {
      const oldStatus = c.status;
      const updated = { ...c, status: newStatus, updatedAt: new Date().toISOString() };
      this.cases.update((prev) => prev.map((item) => (item.id === updated.id ? updated : item)));
      this.selectedCase.set(updated);
      const eventItem: CaseAudit = {
        id: Date.now(),
        caseId: updated.id,
        action: 'STATUS_CHANGED',
        oldStatus,
        newStatus,
        actor: user.name,
        notes: `Estado actualizado a ${newStatus}`,
        createdAt: updated.updatedAt,
      };
      const next = [eventItem, ...this.loadLocalAudit(updated.id)];
      this.saveLocalAudit(updated.id, next);
      if (this.selectedCase()?.id === updated.id) {
        this.auditTrail.set(next);
      }
    }
  }

  sendComment(): void {
    const user = this.currentUser();
    const active = this.selectedCase();
    if (!user || !active || !this.newComment.trim()) return;

    const text = this.newComment.trim();
    this.newComment = '';

    if (this.backendStatus() === 'connected') {
      this.caseService
        .addComment(active.id, {
          authorName: user.name,
          authorRole: user.role,
          message: text,
        })
        .subscribe({
          next: (saved) => this.comments.update((prev) => [...prev, saved]),
        });
    } else {
      const nextMsg: CaseComment = {
        id: Date.now(),
        caseId: active.id,
        authorName: user.name,
        authorRole: user.role,
        message: text,
        createdAt: new Date().toISOString(),
      };
      this.comments.update((prev) => {
        const updated = [...prev, nextMsg];
        this.saveLocalComments(active.id, updated);
        return updated;
      });
    }
  }

  private loadLocalAudit(caseId: string): CaseAudit[] {
    const mem = this.auditMap.get(caseId);
    if (mem) return mem;
    try {
      const raw = localStorage.getItem(`sla_audit_${caseId}`);
      const parsed = raw ? (JSON.parse(raw) as CaseAudit[]) : [];
      this.auditMap.set(caseId, parsed);
      return parsed;
    } catch {
      return [];
    }
  }

  private saveLocalAudit(caseId: string, list: CaseAudit[]): void {
    this.auditMap.set(caseId, list);
    try {
      localStorage.setItem(`sla_audit_${caseId}`, JSON.stringify(list));
    } catch {
      // ignore storage errors
    }
  }

  private loadLocalComments(caseId: string): CaseComment[] {
    try {
      const raw = localStorage.getItem(`sla_comments_${caseId}`);
      return raw ? (JSON.parse(raw) as CaseComment[]) : [];
    } catch {
      return [];
    }
  }

  private saveLocalComments(caseId: string, list: CaseComment[]): void {
    try {
      localStorage.setItem(`sla_comments_${caseId}`, JSON.stringify(list));
    } catch {
      // ignore storage errors
    }
  }

  changePriority(c: SlaCase, event: Event): void {
    const user = this.currentUser();
    if (!user || user.role !== 'STAFF') return;

    const newPriority = (event.target as HTMLSelectElement).value as CasePriority;
    const hours = newPriority === 'CRITICAL' ? 4 : newPriority === 'HIGH' ? 24 : newPriority === 'LOW' ? 72 : 48;
    const slaDueAt = new Date(new Date(c.createdAt).getTime() + hours * 36e5).toISOString();
    const updated = { ...c, priority: newPriority, slaDueAt, updatedAt: new Date().toISOString() };
    this.cases.update((prev) => prev.map((item) => (item.id === updated.id ? updated : item)));
    if (this.selectedCase()?.id === updated.id) {
      this.selectedCase.set(updated);
    }
    const eventItem: CaseAudit = {
      id: Date.now(),
      caseId: updated.id,
      action: 'PRIORITY_ASSIGNED',
      oldStatus: c.priority,
      newStatus: newPriority,
      actor: user.name,
      notes: `Nivel SLA asignado a ${newPriority} (${hours}h)`,
      createdAt: updated.updatedAt,
    };
    const next = [eventItem, ...this.loadLocalAudit(updated.id)];
    this.saveLocalAudit(updated.id, next);
    if (this.selectedCase()?.id === updated.id) {
      this.auditTrail.set(next);
    }
  }

  changeAssignee(c: SlaCase, event: Event): void {
    const user = this.currentUser();
    if (!user || user.role !== 'STAFF') return;

    const newAssignee = (event.target as HTMLInputElement).value.trim() || 'Unassigned';
    if (newAssignee === c.assignedTo) return;

    const updated = { ...c, assignedTo: newAssignee, updatedAt: new Date().toISOString() };
    this.cases.update((prev) => prev.map((item) => (item.id === updated.id ? updated : item)));
    if (this.selectedCase()?.id === updated.id) {
      this.selectedCase.set(updated);
    }
    const eventItem: CaseAudit = {
      id: Date.now(),
      caseId: updated.id,
      action: 'ASSIGNEE_CHANGED',
      oldStatus: c.assignedTo,
      newStatus: newAssignee,
      actor: user.name,
      notes: `Caso reasignado de ${c.assignedTo} a ${newAssignee}`,
      createdAt: updated.updatedAt,
    };
    const next = [eventItem, ...this.loadLocalAudit(updated.id)];
    this.saveLocalAudit(updated.id, next);
    if (this.selectedCase()?.id === updated.id) {
      this.auditTrail.set(next);
    }
  }

  getAuditForCase(caseId: string): CaseAudit[] {
    return this.loadLocalAudit(caseId);
  }

  getSlaState(c: SlaCase): 'ok' | 'risk' | 'breached' {
    if (c.status === 'RESOLVED' || c.status === 'CLOSED') return 'ok';
    const diffHours = (new Date(c.slaDueAt).getTime() - Date.now()) / 36e5;
    if (diffHours < 0) return 'breached';
    if (diffHours <= 4) return 'risk';
    return 'ok';
  }
}
