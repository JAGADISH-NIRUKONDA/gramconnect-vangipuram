import { randomUUID } from 'node:crypto';
import type {
  ServiceRequest,
  ServiceRequestStatus,
} from '../domain/service-request.entity';
import type { ServiceRequestRepository } from '../infrastructure/service-request.repository';
import type { ServiceStatusHistoryRepository } from '../infrastructure/service-status-history.repository';
import {
  ServiceNotFoundError,
  ServiceValidationError,
} from './submit-service-request.usecase';

const CANCELLABLE_STATUSES = new Set<ServiceRequestStatus>([
  'SUBMITTED',
  'UNDER_REVIEW',
  'INFO_REQUESTED',
]);

export interface CancelServiceRequestInput {
  requestId: string;
  actorId: string;
  reason?: string;
  isAdmin?: boolean;
}

export class CancelServiceRequestUseCase {
  constructor(
    private readonly repository: ServiceRequestRepository,
    private readonly historyRepo?: ServiceStatusHistoryRepository,
  ) {}

  async execute(input: Partial<CancelServiceRequestInput>): Promise<ServiceRequest> {
    const errors: Record<string, string> = {};
    if (!input.requestId?.trim()) errors.requestId = 'requestId is required.';
    if (!input.actorId?.trim()) errors.actorId = 'actorId is required.';
    if (Object.keys(errors).length > 0) throw new ServiceValidationError(errors);

    const existing = await this.repository.findById(input.requestId!.trim());
    if (!existing) throw new ServiceNotFoundError();

    if (!input.isAdmin && existing.citizenId !== input.actorId!.trim()) {
      throw new ServiceValidationError({
        actorId: 'Only the request owner can cancel this service request.',
      });
    }
    if (!CANCELLABLE_STATUSES.has(existing.status)) {
      throw new ServiceValidationError({
        status: `Cannot cancel a request in ${existing.status} state.`,
      });
    }

    const now = new Date();
    const saved = await this.repository.update({
      ...existing,
      status: 'CANCELLED',
      reviewerNote: input.reason?.trim() || existing.reviewerNote,
      updatedAt: now,
    });

    if (this.historyRepo) {
      await this.historyRepo.append({
        id: randomUUID(),
        serviceRequestId: saved.id,
        fromStatus: existing.status,
        toStatus: 'CANCELLED',
        actorId: input.actorId!.trim(),
        note: input.reason?.trim() || 'Cancelled by requester',
        createdAt: now,
      });
    }

    return saved;
  }
}
