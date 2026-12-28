import { randomUUID } from 'node:crypto';
import type { Complaint } from '../domain/complaint.entity';
import type { ComplaintHistoryRepository } from '../infrastructure/complaint-history.repository';
import type { ComplaintRepository } from '../infrastructure/complaint.repository';
import { NotFoundError } from './add-complaint-attachment.usecase';
import { ValidationError } from './submit-complaint.usecase';

export interface ReassignComplaintInput {
  complaintId: string;
  newStaffId: string;
  reassignedBy: string;
  reason: string;
}

export class ReassignComplaintUseCase {
  constructor(
    private readonly repository: ComplaintRepository,
    private readonly historyRepo?: ComplaintHistoryRepository,
  ) {}

  async execute(input: Partial<ReassignComplaintInput>): Promise<Complaint> {
    const errors: Record<string, string> = {};
    if (!input.complaintId?.trim()) errors.complaintId = 'complaintId is required.';
    if (!input.newStaffId?.trim()) errors.newStaffId = 'newStaffId is required.';
    if (!input.reassignedBy?.trim()) errors.reassignedBy = 'reassignedBy is required.';
    if (!input.reason || input.reason.trim().length < 5) {
      errors.reason = 'Reassignment reason must be at least 5 characters.';
    }
    if (Object.keys(errors).length > 0) throw new ValidationError(errors);

    const existing = await this.repository.findById(input.complaintId!.trim());
    if (!existing) throw new NotFoundError('Complaint not found.');

    if (existing.status === 'CLOSED' || existing.status === 'REJECTED') {
      throw new ValidationError({
        status: `Cannot reassign a complaint in ${existing.status} state.`,
      });
    }
    if (!existing.assignedStaffId) {
      throw new ValidationError({
        assignedStaffId: 'Complaint is not currently assigned; use assign instead.',
      });
    }
    if (existing.assignedStaffId === input.newStaffId!.trim()) {
      throw new ValidationError({
        newStaffId: 'Complaint is already assigned to this staff member.',
      });
    }

    const now = new Date();
    const saved = await this.repository.update({
      ...existing,
      assignedStaffId: input.newStaffId!.trim(),
      assignedAt: now,
      updatedAt: now,
    });

    if (this.historyRepo) {
      await this.historyRepo.append({
        id: randomUUID(),
        complaintId: saved.id,
        action: 'REASSIGNED',
        actorId: input.reassignedBy!.trim(),
        fromValue: existing.assignedStaffId,
        toValue: saved.assignedStaffId,
        note: input.reason!.trim(),
        createdAt: now,
      });
    }

    return saved;
  }
}
