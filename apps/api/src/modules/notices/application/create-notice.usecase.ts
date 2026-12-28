import { randomUUID } from 'node:crypto';
import {
  createNoticeEntity,
  type Notice,
  type NoticeCategory,
} from '../domain/notice.entity';
import type { NoticeRepository } from '../infrastructure/notice.repository';

export class NoticeValidationError extends Error {
  constructor(public readonly details: Record<string, string>) {
    super('Validation failed');
    this.name = 'NoticeValidationError';
  }
}

export class NoticeNotFoundError extends Error {
  constructor(message = 'Notice not found.') {
    super(message);
    this.name = 'NoticeNotFoundError';
  }
}

export const VALID_NOTICE_CATEGORIES = new Set<NoticeCategory>([
  'GRAM_SABHA',
  'WATER_SUPPLY',
  'HEALTH',
  'TAX_DEADLINE',
  'POWER_OUTAGE',
  'SCHEME_UPDATE',
  'EMERGENCY',
  'GENERAL',
]);

export interface CreateNoticeInput {
  title: string;
  body: string;
  titleTe?: string | null;
  bodyTe?: string | null;
  category?: NoticeCategory;
  wardNumbers?: number[];
  createdBy: string;
  expiresAt?: string | Date | null;
}

export class CreateNoticeUseCase {
  constructor(private readonly repository: NoticeRepository) {}

  async execute(input: Partial<CreateNoticeInput>): Promise<Notice> {
    const errors: Record<string, string> = {};
    if (!input.title || input.title.trim().length < 3 || input.title.trim().length > 200) {
      errors.title = 'Title must be between 3 and 200 characters.';
    }
    if (!input.body || input.body.trim().length < 10) {
      errors.body = 'Body must be at least 10 characters.';
    }
    if (input.category !== undefined && !VALID_NOTICE_CATEGORIES.has(input.category)) {
      errors.category = 'Invalid notice category.';
    }
    if (!input.createdBy?.trim()) errors.createdBy = 'createdBy is required.';

    let expiresAt: Date | null = null;
    if (input.expiresAt) {
      const parsed =
        input.expiresAt instanceof Date
          ? input.expiresAt
          : new Date(input.expiresAt);
      if (Number.isNaN(parsed.getTime())) {
        errors.expiresAt = 'Invalid expiry date.';
      } else {
        expiresAt = parsed;
      }
    }

    if (Object.keys(errors).length > 0) throw new NoticeValidationError(errors);

    const wards = Array.isArray(input.wardNumbers)
      ? input.wardNumbers.filter((w) => Number.isInteger(w) && w >= 1)
      : [];

    const notice = createNoticeEntity({
      id: randomUUID(),
      title: input.title!.trim(),
      body: input.body!.trim(),
      titleTe: input.titleTe,
      bodyTe: input.bodyTe,
      category: input.category ?? 'GENERAL',
      wardNumbers: wards,
      createdBy: input.createdBy!.trim(),
      expiresAt,
    });

    return this.repository.create(notice);
  }
}
