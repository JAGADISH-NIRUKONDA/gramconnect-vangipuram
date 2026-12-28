import type { Notice } from '../domain/notice.entity';
import type { NoticeRepository } from '../infrastructure/notice.repository';
import {
  NoticeNotFoundError,
  NoticeValidationError,
} from './create-notice.usecase';

export interface UpdateNoticeExpiryInput {
  noticeId: string;
  expiresAt: string | Date | null;
}

export class UpdateNoticeExpiryUseCase {
  constructor(private readonly repository: NoticeRepository) {}

  async execute(
    input: UpdateNoticeExpiryInput,
    now: Date = new Date(),
  ): Promise<Notice> {
    const existing = await this.repository.findById(input.noticeId.trim());
    if (!existing) throw new NoticeNotFoundError();
    if (existing.status === 'ARCHIVED') {
      throw new NoticeValidationError({
        status: 'Cannot update expiry of an archived notice.',
      });
    }

    let nextExpiry: Date | null = null;
    if (input.expiresAt !== null && input.expiresAt !== undefined) {
      const parsed =
        input.expiresAt instanceof Date
          ? input.expiresAt
          : new Date(input.expiresAt);
      if (Number.isNaN(parsed.getTime())) {
        throw new NoticeValidationError({ expiresAt: 'Invalid expiry date.' });
      }
      if (parsed.getTime() <= now.getTime()) {
        throw new NoticeValidationError({
          expiresAt: 'Expiry date must be in the future.',
        });
      }
      nextExpiry = parsed;
    }

    const nextStatus = existing.status === 'EXPIRED' ? 'DRAFT' : existing.status;
    return this.repository.update({
      ...existing,
      expiresAt: nextExpiry,
      status: nextStatus,
      updatedAt: now,
    });
  }
}

export class ExpireDueNoticesUseCase {
  constructor(private readonly repository: NoticeRepository) {}

  async execute(now: Date = new Date()): Promise<{ expiredCount: number; ids: string[] }> {
    const all = await this.repository.findAll();
    const expiredIds: string[] = [];

    for (const notice of all) {
      if (
        notice.status === 'PUBLISHED' &&
        notice.expiresAt &&
        notice.expiresAt.getTime() <= now.getTime()
      ) {
        await this.repository.update({
          ...notice,
          status: 'EXPIRED',
          updatedAt: now,
        });
        expiredIds.push(notice.id);
      }
    }

    return { expiredCount: expiredIds.length, ids: expiredIds };
  }
}
