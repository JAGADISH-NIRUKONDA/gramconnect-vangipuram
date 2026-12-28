import { randomUUID } from 'node:crypto';
import type { Complaint, ComplaintPriority } from '../domain/complaint.entity';
import type { ComplaintHistoryRepository } from '../infrastructure/complaint-history.repository';
import type { ComplaintRepository } from '../infrastructure/complaint.repository';
import { NotFoundError } from './add-complaint-attachment.usecase';
import { ValidationError } from './submit-complaint.usecase';
import { PRIORITY_SLA_HOURS } from './update-complaint-priority.usecase';

export const MAX_ESCALATION_LEVEL = 3;

const NEXT_PRIORITY: Record<ComplaintPriority, ComplaintPriority> = {
  LOW: 'MEDIUM',
  MEDIUM: 'HIGH',
  HIGH: 'CRITICAL',
  CRITICAL: 'CRITICAL',
};

export interface EscalateComplaintInput {
  complaintId: string;
  escalatedBy: string;
  reason: string;
  assignToStaffId?: string;
}

export function isComplaintSlaBreached(
  complaint: Complaint,
  now: Date = new Date(),
): boolean {
  if (
    complaint.status === 'RESOLVED' ||
    complaint.status === 'CLOSED' ||
    complaint.status === 'REJECTED'
  ) {
    return false;
  }
  const slaMs = PRIORITY_SLA_HOURS[complaint.priority] * 60 * 60 * 1000;
  return now.getTime() - complaint.createdAt.getTime() > slaMs;
}

export class EscalateComplaintUseCase {
  constructor(
    private readonly repository: ComplaintRepository,
    private readonly historyRepo?: ComplaintHistoryRepository,
  ) {}

  async execute(input: Partial<EscalateComplaintInput>): Promise<Complaint> {
    const errors: Record<string, string> = {};
    if (!input.complaintId?.trim()) errors.complaintId = 'complaintId is required.';
    if (!input.escalatedBy?.trim()) errors.escalatedBy = 'escalatedBy is required.';
    if (!input.reason || input.reason.trim().length < 5) {
      errors.reason = 'Escalation reason must be at least 5 characters.';
    }
    if (Object.keys(errors).length > 0) throw new ValidationError(errors);

    const existing = await this.repository.findById(input.complaintId!.trim());
    if (!existing) throw new NotFoundError('Complaint not found.');

    if (
      existing.status === 'RESOLVED' ||
      existing.status === 'CLOSED' ||
      existing.status === 'REJECTED'
    ) {
      throw new ValidationError({
        status: `Cannot escalate a complaint in ${existing.status} state.`,
      });
    }

    if (existing.escalationLevel >= MAX_ESCALATION_LEVEL) {
      throw new ValidationError({
        escalationLevel: `Maximum escalation level (${MAX_ESCALATION_LEVEL}) reached.`,
      });
    }

    const now = new Date();
    const nextLevel = existing.escalationLevel + 1;
    const saved = await this.repository.update({
      ...existing,
      status: 'ESCALATED',
      priority: NEXT_PRIORITY[existing.priority],
      escalationLevel: nextLevel,
      escalatedAt: now,
      assignedStaffId: input.assignToStaffId?.trim() || existing.assignedStaffId,
      updatedAt: now,
    });

    if (this.historyRepo) {
      await this.historyRepo.append({
        id: randomUUID(),
        complaintId: saved.id,
        action: 'ESCALATED',
        actorId: input.escalatedBy!.trim(),
        fromValue: String(existing.escalationLevel),
        toValue: String(nextLevel),
        note: input.reason!.trim(),
        createdAt: now,
      });
    }

    return saved;
  }
}
