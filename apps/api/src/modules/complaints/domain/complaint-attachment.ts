export const ALLOWED_ATTACHMENT_MIME_TYPES = [
  'image/jpeg',
  'image/png',
  'image/webp',
] as const;

export type AttachmentMimeType = (typeof ALLOWED_ATTACHMENT_MIME_TYPES)[number];

export const MAX_ATTACHMENT_SIZE_BYTES = 5 * 1024 * 1024; // 5 MB
export const MAX_ATTACHMENTS_PER_COMPLAINT = 5;

export interface ComplaintAttachment {
  id: string;
  complaintId: string;
  fileUrl: string;
  fileName: string;
  mimeType: AttachmentMimeType;
  sizeBytes: number;
  uploadedBy: string;
  createdAt: Date;
}

const ALLOWED_MIMES = new Set<string>(ALLOWED_ATTACHMENT_MIME_TYPES);

export function isAllowedAttachmentMime(value: unknown): value is AttachmentMimeType {
  return typeof value === 'string' && ALLOWED_MIMES.has(value);
}
