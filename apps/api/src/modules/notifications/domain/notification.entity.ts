export type NotificationType =
  | 'COMPLAINT_UPDATE'
  | 'COMPLAINT_ASSIGNED'
  | 'COMPLAINT_ESCALATED'
  | 'SERVICE_UPDATE'
  | 'SERVICE_INFO_REQUESTED'
  | 'NOTICE_PUBLISHED'
  | 'SYSTEM';

export interface Notification {
  id: string;
  userId: string;
  type: NotificationType;
  title: string;
  message: string;
  referenceType?: 'COMPLAINT' | 'SERVICE_REQUEST' | 'NOTICE' | null;
  referenceId?: string | null;
  isRead: boolean;
  readAt: Date | null;
  createdAt: Date;
}

export function createNotificationEntity(
  input: Omit<Notification, 'isRead' | 'readAt' | 'createdAt'>,
  now: Date = new Date(),
): Notification {
  return {
    ...input,
    title: input.title.trim(),
    message: input.message.trim(),
    referenceType: input.referenceType ?? null,
    referenceId: input.referenceId ?? null,
    isRead: false,
    readAt: null,
    createdAt: now,
  };
}
