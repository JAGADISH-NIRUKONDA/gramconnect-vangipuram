import type { ComplaintStatus } from './complaint.entity';

export const ALLOWED_STATUS_TRANSITIONS: Record<
  ComplaintStatus,
  readonly ComplaintStatus[]
> = {
  OPEN: ['ASSIGNED', 'IN_PROGRESS', 'ESCALATED', 'REJECTED'],
  ASSIGNED: ['IN_PROGRESS', 'ESCALATED', 'REJECTED'],
  IN_PROGRESS: ['RESOLVED', 'ESCALATED', 'REJECTED'],
  ESCALATED: ['IN_PROGRESS', 'RESOLVED', 'REJECTED'],
  RESOLVED: ['CLOSED', 'IN_PROGRESS'],
  CLOSED: [],
  REJECTED: [],
};

export function canTransitionComplaintStatus(
  from: ComplaintStatus,
  to: ComplaintStatus,
): boolean {
  return ALLOWED_STATUS_TRANSITIONS[from].includes(to);
}

export function isValidComplaintStatus(value: unknown): value is ComplaintStatus {
  return typeof value === 'string' && value in ALLOWED_STATUS_TRANSITIONS;
}
