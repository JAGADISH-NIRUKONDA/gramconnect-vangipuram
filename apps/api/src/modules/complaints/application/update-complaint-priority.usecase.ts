import { randomUUID } from 'node:crypto';
import type { Complaint, ComplaintPriority } from '../domain/complaint.entity';
import type { ComplaintHistoryRepository } from '../infrastructure/complaint-history.repository';
import type { ComplaintRepository } from '../infrastructure/complaint.repository';
import { NotFoundError } from './add-complaint-attachment.usecase';
import { ValidationError } from './submit-complaint.usecase';

export interface UpdateComplaintPriorityInput {
  complaintId: string;
  priority: ComplaintPriority;
  updatedBy: string;
  reason?: string;
}

const VALID_PRIORITIES = new Set<ComplaintPriority>([
  'LOW',
  'MEDIUM',
  'HIGH',
  'CRITICAL',
]);

export const PRIORITY_SLA_HOURS: Record<ComplaintPriority, number> = {
  LOW: 120,
  MEDIUM: 72,
  HIGH: 24,
  CRITICAL: 6,
};

export class UpdateComplaintPriorityUseCase {
  constructor(
    private readonly repository: ComplaintRepository,
    private readonly historyRepo?: ComplaintHistoryRepository,
  ) {}

  async execute(input: Partial<UpdateComplaintPriorityInput>): Promise<Complaint> {
    const errors: Record<string, string> = {};
    if (!input.complaintId?.trim()) errors.complaintId = 'complaintId is required.';
    if (!input.priority || !VALID_PRIORITIES.has(input.priority)) {
      errors.priority = 'Invalid priority value.';
    }
    if (!input.updatedBy?.trim()) errors.updatedBy = 'updatedBy is required.';
    if (Object.keys(errors).length > 0) throw new ValidationError(errors);

    const existing = await this.repository.findById(input.complaintId!.trim());
    if (!existing) throw new NotFoundError('Complaint not found.');

    if (existing.status === 'CLOSED' || existing.status === 'REJECTED') {
      throw new ValidationError({
        status: `Cannot change priority of a ${existing.status} complaint.`,
      });
    }

    const now = new Date();
    const saved = await this.repository.update({
      ...existing,
      priority: input.priority!,
      updatedAt: now,
    });

    if (this.historyRepo && existing.priority !== saved.priority) {
      await this.historyRepo.append({
        id: randomUUID(),
        complaintId: saved.id,
        action: 'PRIORITY_CHANGED',
        actorId: input.updatedBy!.trim(),
        fromValue: existing.priority,
        toValue: saved.priority,
        note: input.reason?.trim() || null,
        createdAt: now,
      });
    }

    return saved;
  }
}
