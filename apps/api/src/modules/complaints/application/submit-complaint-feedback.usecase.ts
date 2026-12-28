import { randomUUID } from 'node:crypto';
import type { ComplaintFeedback } from '../domain/complaint-feedback';
import type { ComplaintFeedbackRepository } from '../infrastructure/complaint-feedback.repository';
import type { ComplaintHistoryRepository } from '../infrastructure/complaint-history.repository';
import type { ComplaintRepository } from '../infrastructure/complaint.repository';
import { NotFoundError } from './add-complaint-attachment.usecase';
import { ValidationError } from './submit-complaint.usecase';

export interface SubmitComplaintFeedbackInput {
  complaintId: string;
  citizenId: string;
  rating: number;
  comment?: string;
}

export class SubmitComplaintFeedbackUseCase {
  constructor(
    private readonly complaintRepo: ComplaintRepository,
    private readonly feedbackRepo: ComplaintFeedbackRepository,
    private readonly historyRepo?: ComplaintHistoryRepository,
  ) {}

  async execute(
    input: Partial<SubmitComplaintFeedbackInput>,
  ): Promise<ComplaintFeedback> {
    const errors: Record<string, string> = {};
    if (!input.complaintId?.trim()) errors.complaintId = 'complaintId is required.';
    if (!input.citizenId?.trim()) errors.citizenId = 'citizenId is required.';
    if (
      typeof input.rating !== 'number' ||
      !Number.isInteger(input.rating) ||
      input.rating < 1 ||
      input.rating > 5
    ) {
      errors.rating = 'Rating must be an integer between 1 and 5.';
    }
    if (Object.keys(errors).length > 0) throw new ValidationError(errors);

    const complaint = await this.complaintRepo.findById(input.complaintId!.trim());
    if (!complaint) throw new NotFoundError('Complaint not found.');

    if (complaint.status !== 'RESOLVED' && complaint.status !== 'CLOSED') {
      throw new ValidationError({
        status: 'Feedback can only be submitted after resolution.',
      });
    }
    if (complaint.citizenId !== input.citizenId!.trim()) {
      throw new ValidationError({
        citizenId: 'Only the complaint owner can submit feedback.',
      });
    }

    const existing = await this.feedbackRepo.findByComplaintId(complaint.id);
    if (existing) {
      throw new ValidationError({
        feedback: 'Feedback has already been submitted for this complaint.',
      });
    }

    const now = new Date();
    const saved = await this.feedbackRepo.create({
      id: randomUUID(),
      complaintId: complaint.id,
      citizenId: input.citizenId!.trim(),
      rating: input.rating!,
      comment: input.comment?.trim() || null,
      createdAt: now,
    });

    if (this.historyRepo) {
      await this.historyRepo.append({
        id: randomUUID(),
        complaintId: complaint.id,
        action: 'FEEDBACK_SUBMITTED',
        actorId: saved.citizenId,
        toValue: String(saved.rating),
        note: saved.comment,
        createdAt: now,
      });
    }

    return saved;
  }
}
