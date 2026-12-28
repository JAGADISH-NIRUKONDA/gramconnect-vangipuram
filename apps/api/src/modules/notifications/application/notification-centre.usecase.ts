import { randomUUID } from 'node:crypto';
import {
  createNotificationEntity,
  type Notification,
  type NotificationType,
} from '../domain/notification.entity';
import type { NotificationRepository } from '../infrastructure/notification.repository';

export interface SendNotificationInput {
  userId: string;
  type: NotificationType;
  title: string;
  message: string;
  referenceType?: 'COMPLAINT' | 'SERVICE_REQUEST' | 'NOTICE' | null;
  referenceId?: string | null;
}

export class NotificationCentreService {
  constructor(private readonly repository: NotificationRepository) {}

  async create(input: SendNotificationInput): Promise<Notification> {
    return this.repository.create(
      createNotificationEntity({
        id: randomUUID(),
        userId: input.userId.trim(),
        type: input.type,
        title: input.title,
        message: input.message,
        referenceType: input.referenceType,
        referenceId: input.referenceId,
      }),
    );
  }

  async list(userId: string, unreadOnly = false): Promise<{
    items: Notification[];
    unreadCount: number;
  }> {
    const [items, unreadCount] = await Promise.all([
      this.repository.findByUserId(userId, unreadOnly),
      this.repository.countUnread(userId),
    ]);
    return { items, unreadCount };
  }

  async markRead(notificationId: string, userId: string): Promise<Notification | null> {
    const found = await this.repository.findById(notificationId);
    if (!found || found.userId !== userId) return null;
    return this.repository.markRead(notificationId, new Date());
  }

  async markAllRead(userId: string): Promise<{ updatedCount: number }> {
    const updatedCount = await this.repository.markAllRead(userId, new Date());
    return { updatedCount };
  }
}
