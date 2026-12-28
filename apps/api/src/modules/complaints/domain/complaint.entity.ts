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
  title: string;
  description: string;
  wardNumber: number;
  location?: string | null;
  citizenId: string;
  status: ComplaintStatus;
  priority: ComplaintPriority;
  createdAt: Date;
  updatedAt: Date;
}

export interface CreateComplaintRecord {
  id: string;
  title: string;
  description: string;
  wardNumber: number;
  location?: string | null;
  citizenId: string;
  status?: ComplaintStatus;
  priority?: ComplaintPriority;
}

export function createComplaintEntity(
  input: CreateComplaintRecord,
  now: Date = new Date(),
): Complaint {
  return {
    id: input.id,
    title: input.title.trim(),
    description: input.description.trim(),
    wardNumber: input.wardNumber,
    location: input.location?.trim() || null,
    citizenId: input.citizenId,
    status: input.status ?? 'OPEN',
    priority: input.priority ?? 'MEDIUM',
    createdAt: now,
    updatedAt: now,
  };
}
