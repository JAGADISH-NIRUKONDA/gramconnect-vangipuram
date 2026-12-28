import type { Notice } from '../domain/notice.entity';
import type { NoticeRepository } from '../infrastructure/notice.repository';
import {
  NoticeNotFoundError,
  NoticeValidationError,
} from './create-notice.usecase';

export class PublishNoticeUseCase {
  constructor(private readonly repository: NoticeRepository) {}

  async execute(noticeId: string, now: Date = new Date()): Promise<Notice> {
    const existing = await this.repository.findById(noticeId.trim());
    if (!existing) throw new NoticeNotFoundError();

    if (existing.status === 'PUBLISHED') {
      throw new NoticeValidationError({ status: 'Notice is already published.' });
    }
    if (existing.status === 'ARCHIVED') {
      throw new NoticeValidationError({ status: 'Archived notice cannot be published.' });
    }
    if (existing.expiresAt && existing.expiresAt.getTime() <= now.getTime()) {
      throw new NoticeValidationError({
        expiresAt: 'Cannot publish a notice whose expiry date has passed.',
      });
    }

    return this.repository.update({
      ...existing,
      status: 'PUBLISHED',
      publishedAt: now,
      updatedAt: now,
    });
  }
}

export class ArchiveNoticeUseCase {
  constructor(private readonly repository: NoticeRepository) {}

  async execute(noticeId: string, now: Date = new Date()): Promise<Notice> {
    const existing = await this.repository.findById(noticeId.trim());
    if (!existing) throw new NoticeNotFoundError();

    return this.repository.update({
      ...existing,
      status: 'ARCHIVED',
      updatedAt: now,
    });
  }
}
