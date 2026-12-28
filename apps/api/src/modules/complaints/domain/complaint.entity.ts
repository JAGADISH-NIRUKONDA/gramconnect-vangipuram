import type { ComplaintCategory } from './complaint-category';

export type ComplaintStatus =
  | 'OPEN'
  | 'ASSIGNED'
  | 'IN_PROGRESS'
  | 'ESCALATED'
  | 'RESOLVED'
  | 'CLOSED'
  | 'REJECTED';

export type ComplaintPriority = 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL';

export interface Complaint {
  id: string;
  complaintNumber: string;
  title: string;
  description: string;
  category: ComplaintCategory;
  wardNumber: number;
  location?: string | null;
  citizenId: string;
  assignedStaffId: string | null;
  assignedAt: Date | null;
  status: ComplaintStatus;
  priority: ComplaintPriority;
  escalationLevel: number;
  escalatedAt: Date | null;
  createdAt: Date;
  updatedAt: Date;
}

export interface CreateComplaintRecord {
  id: string;
  complaintNumber: string;
  title: string;
  description: string;
  category?: ComplaintCategory;
  wardNumber: number;
  location?: string | null;
  citizenId: string;
  assignedStaffId?: string | null;
  assignedAt?: Date | null;
  status?: ComplaintStatus;
  priority?: ComplaintPriority;
  escalationLevel?: number;
  escalatedAt?: Date | null;
}

export function createComplaintEntity(
  input: CreateComplaintRecord,
  now: Date = new Date(),
): Complaint {
  return {
    id: input.id,
    complaintNumber: input.complaintNumber,
    title: input.title.trim(),
    description: input.description.trim(),
    category: input.category ?? 'OTHER',
    wardNumber: input.wardNumber,
    location: input.location?.trim() || null,
    citizenId: input.citizenId,
    assignedStaffId: input.assignedStaffId ?? null,
    assignedAt: input.assignedAt ?? null,
    status: input.status ?? 'OPEN',
    priority: input.priority ?? 'MEDIUM',
    escalationLevel: input.escalationLevel ?? 0,
    escalatedAt: input.escalatedAt ?? null,
    createdAt: now,
    updatedAt: now,
  };
}
