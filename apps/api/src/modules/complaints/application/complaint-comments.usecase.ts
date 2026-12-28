import { randomUUID } from 'node:crypto';
import type {
  CommentAuthorRole,
  ComplaintComment,
} from '../domain/complaint-comment';
import type { ComplaintCommentRepository } from '../infrastructure/complaint-comment.repository';
import type { ComplaintHistoryRepository } from '../infrastructure/complaint-history.repository';
import type { ComplaintRepository } from '../infrastructure/complaint.repository';
import { NotFoundError } from './add-complaint-attachment.usecase';
import { ValidationError } from './submit-complaint.usecase';

export interface AddComplaintCommentInput {
  complaintId: string;
  authorId: string;
  authorRole: CommentAuthorRole;
  body: string;
  isInternal?: boolean;
}

const VALID_ROLES = new Set<CommentAuthorRole>([
  'CITIZEN',
  'STAFF',
  'SECRETARY',
  'ADMIN',
]);

export class AddComplaintCommentUseCase {
  constructor(
    private readonly complaintRepo: ComplaintRepository,
    private readonly commentRepo: ComplaintCommentRepository,
    private readonly historyRepo?: ComplaintHistoryRepository,
  ) {}

  async execute(input: Partial<AddComplaintCommentInput>): Promise<ComplaintComment> {
    const errors: Record<string, string> = {};
    if (!input.complaintId?.trim()) errors.complaintId = 'complaintId is required.';
    if (!input.authorId?.trim()) errors.authorId = 'authorId is required.';
    if (!input.authorRole || !VALID_ROLES.has(input.authorRole)) {
      errors.authorRole = 'Invalid authorRole.';
    }
    if (!input.body || input.body.trim().length < 1 || input.body.trim().length > 2000) {
      errors.body = 'Comment body must be between 1 and 2000 characters.';
    }
    if (Object.keys(errors).length > 0) throw new ValidationError(errors);

    const complaint = await this.complaintRepo.findById(input.complaintId!.trim());
    if (!complaint) throw new NotFoundError('Complaint not found.');

    const now = new Date();
    const isInternal = input.authorRole === 'CITIZEN' ? false : Boolean(input.isInternal);
    const saved = await this.commentRepo.create({
      id: randomUUID(),
      complaintId: complaint.id,
      authorId: input.authorId!.trim(),
      authorRole: input.authorRole!,
      body: input.body!.trim(),
      isInternal,
      createdAt: now,
    });

    if (this.historyRepo) {
      await this.historyRepo.append({
        id: randomUUID(),
        complaintId: complaint.id,
        action: 'COMMENT_ADDED',
        actorId: saved.authorId,
        note: isInternal ? 'Internal note added' : 'Comment added',
        createdAt: now,
      });
    }

    return saved;
  }
}

export class ListComplaintCommentsUseCase {
  constructor(
    private readonly complaintRepo: ComplaintRepository,
    private readonly commentRepo: ComplaintCommentRepository,
  ) {}

  async execute(
    complaintId: string,
    includeInternal = false,
  ): Promise<ComplaintComment[]> {
    const complaint = await this.complaintRepo.findById(complaintId);
    if (!complaint) throw new NotFoundError('Complaint not found.');
    return this.commentRepo.findByComplaintId(complaint.id, includeInternal);
  }
}
