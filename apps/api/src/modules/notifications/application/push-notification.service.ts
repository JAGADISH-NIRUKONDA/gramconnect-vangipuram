import { randomUUID } from 'node:crypto';
import type {
  PushDeviceToken,
  PushPayload,
  PushPlatform,
  PushSendResult,
} from '../domain/push-token.entity';
import type {
  PushProvider,
  PushTokenRepository,
} from '../infrastructure/push-provider';

const VALID_PLATFORMS = new Set<PushPlatform>(['ANDROID', 'IOS', 'WEB']);

export class PushNotificationService {
  constructor(
    private readonly tokenRepo: PushTokenRepository,
    private readonly provider: PushProvider,
  ) {}

  async registerDevice(input: {
    userId: string;
    token: string;
    platform: PushPlatform;
  }): Promise<PushDeviceToken> {
    if (!input.userId?.trim() || !input.token?.trim()) {
      throw new Error('userId and token are required.');
    }
    if (!VALID_PLATFORMS.has(input.platform)) {
      throw new Error('Invalid push platform.');
    }
    const now = new Date();
    return this.tokenRepo.upsert({
      id: randomUUID(),
      userId: input.userId.trim(),
      token: input.token.trim(),
      platform: input.platform,
      isActive: true,
      createdAt: now,
      updatedAt: now,
    });
  }

  async unregisterDevice(userId: string, token: string): Promise<boolean> {
    return this.tokenRepo.deactivate(userId.trim(), token.trim());
  }

  async sendToUser(userId: string, payload: PushPayload): Promise<PushSendResult[]> {
    const devices = await this.tokenRepo.findActiveByUserId(userId);
    if (devices.length === 0) return [];
    return this.provider.sendBatch(
      devices.map((d) => d.token),
      payload,
    );
  }
}
