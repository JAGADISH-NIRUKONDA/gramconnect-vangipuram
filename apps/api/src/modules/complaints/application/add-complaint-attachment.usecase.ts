import { randomUUID } from 'node:crypto';
import {
  isAllowedAttachmentMime,
  MAX_ATTACHMENTS_PER_COMPLAINT,
  MAX_ATTACHMENT_SIZE_BYTES,
  type AttachmentMimeType,
  type ComplaintAttachment,
} from '../domain/complaint-attachment';
import type { ComplaintAttachmentRepository } from '../infrastructure/complaint-attachment.repository';
import type { ComplaintRepository } from '../infrastructure/complaint.repository';
import { ValidationError } from './submit-complaint.usecase';

export interface AddComplaintAttachmentInput {
  complaintId: string;
  fileUrl: string;
  fileName: string;
  mimeType: AttachmentMimeType;
  sizeBytes: number;
  uploadedBy: string;
}

export class NotFoundError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'NotFoundError';
  }
}

export class AddComplaintAttachmentUseCase {
  constructor(
    private readonly complaintRepo: ComplaintRepository,
    private readonly attachmentRepo: ComplaintAttachmentRepository,
  ) {}

  async execute(
    input: Partial<AddComplaintAttachmentInput>,
  ): Promise<ComplaintAttachment> {
    const errors: Record<string, string> = {};
    if (!input.complaintId?.trim()) errors.complaintId = 'complaintId is required.';
    if (!input.fileUrl?.trim() || !/^https?:\/\//i.test(input.fileUrl.trim())) {
      errors.fileUrl = 'Valid http(s) fileUrl is required.';
    }
    if (!input.fileName?.trim()) errors.fileName = 'fileName is required.';
    if (!isAllowedAttachmentMime(input.mimeType)) {
      errors.mimeType = 'Allowed mime types: image/jpeg, image/png, image/webp.';
    }
    if (
      typeof input.sizeBytes !== 'number' ||
      input.sizeBytes <= 0 ||
      input.sizeBytes > MAX_ATTACHMENT_SIZE_BYTES
    ) {
      errors.sizeBytes = `File size must be between 1 and ${MAX_ATTACHMENT_SIZE_BYTES} bytes.`;
    }
    if (!input.uploadedBy?.trim()) errors.uploadedBy = 'uploadedBy is required.';

    if (Object.keys(errors).length > 0) throw new ValidationError(errors);

    const complaint = await this.complaintRepo.findById(input.complaintId!.trim());
    if (!complaint) throw new NotFoundError('Complaint not found.');

    const existingCount = await this.attachmentRepo.countByComplaintId(complaint.id);
    if (existingCount >= MAX_ATTACHMENTS_PER_COMPLAINT) {
      throw new ValidationError({
        attachments: `Maximum ${MAX_ATTACHMENTS_PER_COMPLAINT} photo attachments allowed.`,
      });
    }

    return this.attachmentRepo.create({
      id: randomUUID(),
      complaintId: complaint.id,
      fileUrl: input.fileUrl!.trim(),
      fileName: input.fileName!.trim(),
      mimeType: input.mimeType!,
      sizeBytes: input.sizeBytes!,
      uploadedBy: input.uploadedBy!.trim(),
      createdAt: new Date(),
    });
  }
}
