export type NoticeStatus = 'DRAFT' | 'PUBLISHED' | 'EXPIRED' | 'ARCHIVED';

export type NoticeCategory =
  | 'GRAM_SABHA'
  | 'WATER_SUPPLY'
  | 'HEALTH'
  | 'TAX_DEADLINE'
  | 'POWER_OUTAGE'
  | 'SCHEME_UPDATE'
  | 'EMERGENCY'
  | 'GENERAL';

export interface Notice {
  id: string;
  title: string;
  body: string;
  titleTe: string | null;
  bodyTe: string | null;
  category: NoticeCategory;
  status: NoticeStatus;
  wardNumbers: number[]; // empty means all wards
  createdBy: string;
  publishedAt: Date | null;
  expiresAt: Date | null;
  createdAt: Date;
  updatedAt: Date;
}

export interface CreateNoticeRecord {
  id: string;
  title: string;
  body: string;
  titleTe?: string | null;
  bodyTe?: string | null;
  category?: NoticeCategory;
  status?: NoticeStatus;
  wardNumbers?: number[];
  createdBy: string;
  publishedAt?: Date | null;
  expiresAt?: Date | null;
}

export function createNoticeEntity(
  input: CreateNoticeRecord,
  now: Date = new Date(),
): Notice {
  return {
    id: input.id,
    title: input.title.trim(),
    body: input.body.trim(),
    titleTe: input.titleTe?.trim() || null,
    bodyTe: input.bodyTe?.trim() || null,
    category: input.category ?? 'GENERAL',
    status: input.status ?? 'DRAFT',
    wardNumbers: input.wardNumbers ? [...input.wardNumbers] : [],
    createdBy: input.createdBy,
    publishedAt: input.publishedAt ?? null,
    expiresAt: input.expiresAt ?? null,
    createdAt: now,
    updatedAt: now,
  };
}
