import type { Complaint } from '../domain/complaint.entity';
import type { ComplaintRepository } from '../infrastructure/complaint.repository';
import { NotFoundError } from './add-complaint-attachment.usecase';
import { ValidationError } from './submit-complaint.usecase';

export interface AssignComplaintInput {
  complaintId: string;
  staffId: string;
  assignedBy: string;
}

export class AssignComplaintUseCase {
  constructor(private readonly repository: ComplaintRepository) {}

  async execute(input: Partial<AssignComplaintInput>): Promise<Complaint> {
    const errors: Record<string, string> = {};
    if (!input.complaintId?.trim()) errors.complaintId = 'complaintId is required.';
    if (!input.staffId?.trim()) errors.staffId = 'staffId is required.';
    if (!input.assignedBy?.trim()) errors.assignedBy = 'assignedBy is required.';
    if (Object.keys(errors).length > 0) throw new ValidationError(errors);

    const existing = await this.repository.findById(input.complaintId!.trim());
    if (!existing) throw new NotFoundError('Complaint not found.');

    if (existing.status === 'CLOSED' || existing.status === 'REJECTED') {
      throw new ValidationError({
        status: `Cannot assign a complaint in ${existing.status} state.`,
      });
    }

    const now = new Date();
    const updated: Complaint = {
      ...existing,
      assignedStaffId: input.staffId!.trim(),
      assignedAt: now,
      status: existing.status === 'OPEN' ? 'ASSIGNED' : existing.status,
      updatedAt: now,
    };

    return this.repository.update(updated);
  }
}
