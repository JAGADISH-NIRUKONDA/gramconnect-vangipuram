import type { ServiceCategory } from './service-category';

export type ServiceRequestStatus =
  | 'SUBMITTED'
  | 'UNDER_REVIEW'
  | 'INFO_REQUESTED'
  | 'APPROVED'
  | 'IN_PROGRESS'
  | 'COMPLETED'
  | 'REJECTED'
  | 'CANCELLED';

export interface ServiceRequest {
  id: string;
  requestNumber: string;
  citizenId: string;
  category: ServiceCategory;
  title: string;
  description: string;
  wardNumber: number;
  status: ServiceRequestStatus;
  assignedStaffId: string | null;
  reviewerNote: string | null;
  createdAt: Date;
  updatedAt: Date;
}

export interface CreateServiceRequestRecord {
  id: string;
  requestNumber: string;
  citizenId: string;
  category?: ServiceCategory;
  title: string;
  description: string;
  wardNumber: number;
  status?: ServiceRequestStatus;
  assignedStaffId?: string | null;
  reviewerNote?: string | null;
}

export function createServiceRequestEntity(
  input: CreateServiceRequestRecord,
  now: Date = new Date(),
): ServiceRequest {
  return {
    id: input.id,
    requestNumber: input.requestNumber,
    citizenId: input.citizenId,
    category: input.category ?? 'OTHER',
    title: input.title.trim(),
    description: input.description.trim(),
    wardNumber: input.wardNumber,
    status: input.status ?? 'SUBMITTED',
    assignedStaffId: input.assignedStaffId ?? null,
    reviewerNote: input.reviewerNote ?? null,
    createdAt: now,
    updatedAt: now,
  };
}
