import type { ComplaintHistoryEntry } from '../domain/complaint-history';

export interface ComplaintHistoryRepository {
  append(entry: ComplaintHistoryEntry): Promise<ComplaintHistoryEntry>;
  findByComplaintId(complaintId: string): Promise<ComplaintHistoryEntry[]>;
}

export class InMemoryComplaintHistoryRepository
  implements ComplaintHistoryRepository
{
  private readonly items: ComplaintHistoryEntry[] = [];

  async append(entry: ComplaintHistoryEntry): Promise<ComplaintHistoryEntry> {
    const copy = { ...entry };
    this.items.push(copy);
    return { ...copy };
  }

  async findByComplaintId(complaintId: string): Promise<ComplaintHistoryEntry[]> {
    return this.items
      .filter((e) => e.complaintId === complaintId)
      .sort((a, b) => a.createdAt.getTime() - b.createdAt.getTime())
      .map((e) => ({ ...e }));
  }
}
