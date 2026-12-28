import type { Notice } from '../domain/notice.entity';

export interface NoticeRepository {
  create(notice: Notice): Promise<Notice>;
  update(notice: Notice): Promise<Notice>;
  findById(id: string): Promise<Notice | null>;
  findAll(): Promise<Notice[]>;
}

export class InMemoryNoticeRepository implements NoticeRepository {
  private readonly items = new Map<string, Notice>();

  async create(notice: Notice): Promise<Notice> {
    const copy = { ...notice, wardNumbers: [...notice.wardNumbers] };
    this.items.set(copy.id, copy);
    return { ...copy, wardNumbers: [...copy.wardNumbers] };
  }

  async update(notice: Notice): Promise<Notice> {
    const copy = { ...notice, wardNumbers: [...notice.wardNumbers] };
    this.items.set(copy.id, copy);
    return { ...copy, wardNumbers: [...copy.wardNumbers] };
  }

  async findById(id: string): Promise<Notice | null> {
    const found = this.items.get(id);
    return found ? { ...found, wardNumbers: [...found.wardNumbers] } : null;
  }

  async findAll(): Promise<Notice[]> {
    return Array.from(this.items.values()).map((n) => ({
      ...n,
      wardNumbers: [...n.wardNumbers],
    }));
  }
}
