export type CasePriority = 'CRITICAL' | 'HIGH' | 'MEDIUM' | 'LOW';
export type CaseStatus = 'OPEN' | 'IN_PROGRESS' | 'RESOLVED' | 'CLOSED';

export interface SlaCase {
  id: string;
  caseCode: string;
  title: string;
  description: string | null;
  priority: CasePriority;
  status: CaseStatus;
  assignedTo: string;
  slaDueAt: string;
  createdAt: string;
  updatedAt: string;
  attachments?: CaseAttachment[];
}

export interface CaseAudit {
  id: number;
  caseId: string;
  action: string;
  oldStatus: string | null;
  newStatus: string | null;
  actor: string;
  notes: string | null;
  createdAt: string;
}

export type UserRole = 'STAFF' | 'CLIENT';

export interface UserSession {
  name: string;
  email: string;
  role: UserRole;
}

export interface CaseComment {
  id: number;
  caseId: string;
  authorName: string;
  authorRole: UserRole;
  message: string;
  createdAt: string;
}

export interface CaseAttachment {
  name: string;
  size: number;
  type: string;
}

export interface StaffMember {
  id: number;
  fullName: string;
  roleTitle: string;
}
