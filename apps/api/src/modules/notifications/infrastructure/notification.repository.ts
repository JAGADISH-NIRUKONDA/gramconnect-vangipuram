import type { Notification } from '../domain/notification.entity';

export interface NotificationRepository {
  create(notification: Notification): Promise<Notification>;
  findById(id: string): Promise<Notification | null>;
  findByUserId(userId: string, unreadOnly?: boolean): Promise<Notification[]>;
  countUnread(userId: string): Promise<number>;
  markRead(id: string, readAt: Date): Promise<Notification | null>;
  markAllRead(userId: string, readAt: Date): Promise<number>;
}

export class InMemoryNotificationRepository implements NotificationRepository {
  private readonly items = new Map<string, Notification>();

  async create(notification: Notification): Promise<Notification> {
    this.items.set(notification.id, { ...notification });
    return { ...notification };
  }

  async findById(id: string): Promise<Notification | null> {
    const found = this.items.get(id);
    return found ? { ...found } : null;
  }

  async findByUserId(userId: string, unreadOnly = false): Promise<Notification[]> {
    return Array.from(this.items.values())
      .filter((n) => n.userId === userId && (!unreadOnly || !n.isRead))
      .sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime())
      .map((n) => ({ ...n }));
  }

  async countUnread(userId: string): Promise<number> {
    let count = 0;
    for (const n of this.items.values()) {
      if (n.userId === userId && !n.isRead) count += 1;
    }
    return count;
  }

  async markRead(id: string, readAt: Date): Promise<Notification | null> {
    const found = this.items.get(id);
    if (!found) return null;
    const updated: Notification = { ...found, isRead: true, readAt };
    this.items.set(id, updated);
    return { ...updated };
  }

  async markAllRead(userId: string, readAt: Date): Promise<number> {
    let updated = 0;
    for (const [id, n] of this.items.entries()) {
      if (n.userId === userId && !n.isRead) {
        this.items.set(id, { ...n, isRead: true, readAt });
        updated += 1;
      }
    }
    return updated;
  }
}
