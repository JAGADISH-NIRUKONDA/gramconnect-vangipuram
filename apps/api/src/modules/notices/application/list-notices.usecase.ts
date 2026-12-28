import {
  localizeNotice,
  type LocalizedNotice,
  type NoticeLanguage,
} from '../domain/notice-localization';
import type { NoticeCategory, NoticeStatus } from '../domain/notice.entity';
import type { NoticeRepository } from '../infrastructure/notice.repository';

export interface ListNoticesQuery {
  category?: NoticeCategory;
  status?: NoticeStatus;
  wardNumber?: number;
  search?: string;
  lang?: NoticeLanguage;
  includeExpired?: boolean;
  page?: number;
  limit?: number;
}

export interface NoticeListResult {
  items: LocalizedNotice[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

export class ListNoticesUseCase {
  constructor(private readonly repository: NoticeRepository) {}

  async execute(
    query: ListNoticesQuery = {},
    now: Date = new Date(),
  ): Promise<NoticeListResult> {
    const page = Math.max(1, Math.floor(query.page ?? 1));
    const limit = Math.min(100, Math.max(1, Math.floor(query.limit ?? 20)));
    const lang: NoticeLanguage = query.lang === 'te' ? 'te' : 'en';
    const search = query.search?.trim().toLowerCase();

    const all = await this.repository.findAll();
    const filtered = all
      .filter((n) => {
        if (query.category && n.category !== query.category) return false;
        if (query.status && n.status !== query.status) return false;
        if (
          !query.includeExpired &&
          n.expiresAt &&
          n.expiresAt.getTime() <= now.getTime()
        ) {
          return false;
        }
        if (
          query.wardNumber !== undefined &&
          n.wardNumbers.length > 0 &&
          !n.wardNumbers.includes(query.wardNumber)
        ) {
          return false;
        }
        if (search) {
          const hay = `${n.title} ${n.body} ${n.titleTe ?? ''} ${n.bodyTe ?? ''}`.toLowerCase();
          if (!hay.includes(search)) return false;
        }
        return true;
      })
      .sort((a, b) => {
        const ta = (a.publishedAt ?? a.createdAt).getTime();
        const tb = (b.publishedAt ?? b.createdAt).getTime();
        return tb - ta;
      });

    const total = filtered.length;
    const start = (page - 1) * limit;
    return {
      items: filtered.slice(start, start + limit).map((n) => localizeNotice(n, lang)),
      total,
      page,
      limit,
      totalPages: Math.max(1, Math.ceil(total / limit)),
    };
  }
}
