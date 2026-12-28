import type {
  ServiceRequest,
  ServiceRequestStatus,
} from '../domain/service-request.entity';
import type { ServiceRequestRepository } from '../infrastructure/service-request.repository';
import {
  ServiceNotFoundError,
  ServiceValidationError,
} from './submit-service-request.usecase';

export type ServiceReviewDecision =
  | 'START_REVIEW'
  | 'APPROVE'
  | 'REJECT'
  | 'MARK_IN_PROGRESS'
  | 'COMPLETE';

const DECISION_MAP: Record<
  ServiceReviewDecision,
  { from: readonly ServiceRequestStatus[]; to: ServiceRequestStatus }
> = {
  START_REVIEW: { from: ['SUBMITTED', 'INFO_REQUESTED'], to: 'UNDER_REVIEW' },
  APPROVE: { from: ['SUBMITTED', 'UNDER_REVIEW'], to: 'APPROVED' },
  REJECT: {
    from: ['SUBMITTED', 'UNDER_REVIEW', 'INFO_REQUESTED', 'APPROVED'],
    to: 'REJECTED',
  },
  MARK_IN_PROGRESS: { from: ['APPROVED'], to: 'IN_PROGRESS' },
  COMPLETE: { from: ['APPROVED', 'IN_PROGRESS'], to: 'COMPLETED' },
};

export interface ReviewServiceRequestInput {
  requestId: string;
  reviewerId: string;
  decision: ServiceReviewDecision;
  note?: string;
  assignToStaffId?: string;
}

export class ReviewServiceRequestUseCase {
  constructor(private readonly repository: ServiceRequestRepository) {}

  async execute(input: Partial<ReviewServiceRequestInput>): Promise<ServiceRequest> {
    const errors: Record<string, string> = {};
    if (!input.requestId?.trim()) errors.requestId = 'requestId is required.';
    if (!input.reviewerId?.trim()) errors.reviewerId = 'reviewerId is required.';
    if (!input.decision || !(input.decision in DECISION_MAP)) {
      errors.decision = 'Invalid review decision.';
    }
    if (input.decision === 'REJECT' && (!input.note || input.note.trim().length < 5)) {
      errors.note = 'Rejection reason must be at least 5 characters.';
    }
    if (Object.keys(errors).length > 0) throw new ServiceValidationError(errors);

    const existing = await this.repository.findById(input.requestId!.trim());
    if (!existing) throw new ServiceNotFoundError();

    const rule = DECISION_MAP[input.decision!];
    if (!rule.from.includes(existing.status)) {
      throw new ServiceValidationError({
        status: `Cannot apply ${input.decision} when status is ${existing.status}.`,
      });
    }

    return this.repository.update({
      ...existing,
      status: rule.to,
      reviewerNote: input.note?.trim() || existing.reviewerNote,
      assignedStaffId: input.assignToStaffId?.trim() || existing.assignedStaffId,
      updatedAt: new Date(),
    });
  }
}
