import type {
  PushDeviceToken,
  PushPayload,
  PushSendResult,
} from '../domain/push-token.entity';

export interface PushTokenRepository {
  upsert(token: PushDeviceToken): Promise<PushDeviceToken>;
  deactivate(userId: string, token: string): Promise<boolean>;
  findActiveByUserId(userId: string): Promise<PushDeviceToken[]>;
}

export class InMemoryPushTokenRepository implements PushTokenRepository {
  private readonly items = new Map<string, PushDeviceToken>();

  async upsert(record: PushDeviceToken): Promise<PushDeviceToken> {
    const existing = Array.from(this.items.values()).find(
      (i) => i.token === record.token,
    );
    const saved: PushDeviceToken = existing
      ? { ...existing, userId: record.userId, platform: record.platform, isActive: true, updatedAt: record.updatedAt }
      : { ...record };
    this.items.set(saved.id, saved);
    return { ...saved };
  }

  async deactivate(userId: string, token: string): Promise<boolean> {
    for (const [id, item] of this.items.entries()) {
      if (item.userId === userId && item.token === token) {
        this.items.set(id, { ...item, isActive: false, updatedAt: new Date() });
        return true;
      }
    }
    return false;
  }

  async findActiveByUserId(userId: string): Promise<PushDeviceToken[]> {
    return Array.from(this.items.values())
      .filter((i) => i.userId === userId && i.isActive)
      .map((i) => ({ ...i }));
  }
}

export interface PushProvider {
  sendBatch(tokens: string[], payload: PushPayload): Promise<PushSendResult[]>;
}

export class ConsolePushProvider implements PushProvider {
  async sendBatch(tokens: string[], _payload: PushPayload): Promise<PushSendResult[]> {
    return tokens.map((token) => ({ token, success: true }));
  }
}
