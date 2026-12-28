import {
  canTransitionComplaintStatus,
  isValidComplaintStatus,
} from '../domain/complaint-status-transitions';
import type { Complaint, ComplaintStatus } from '../domain/complaint.entity';
import type { ComplaintRepository } from '../infrastructure/complaint.repository';
import { NotFoundError } from './add-complaint-attachment.usecase';
import { ValidationError } from './submit-complaint.usecase';

export interface UpdateComplaintStatusInput {
  complaintId: string;
  status: ComplaintStatus;
  updatedBy: string;
  note?: string;
}

export class UpdateComplaintStatusUseCase {
  constructor(private readonly repository: ComplaintRepository) {}

  async execute(input: Partial<UpdateComplaintStatusInput>): Promise<Complaint> {
    const errors: Record<string, string> = {};
    if (!input.complaintId?.trim()) errors.complaintId = 'complaintId is required.';
    if (!isValidComplaintStatus(input.status)) errors.status = 'Invalid status.';
    if (!input.updatedBy?.trim()) errors.updatedBy = 'updatedBy is required.';
    if (Object.keys(errors).length > 0) throw new ValidationError(errors);

    const existing = await this.repository.findById(input.complaintId!.trim());
    if (!existing) throw new NotFoundError('Complaint not found.');

    if (!canTransitionComplaintStatus(existing.status, input.status!)) {
      throw new ValidationError({
        status: `Transition from ${existing.status} to ${input.status} is not allowed.`,
      });
    }

    const updated: Complaint = {
      ...existing,
      status: input.status!,
      updatedAt: new Date(),
    };

    return this.repository.update(updated);
  }
}
