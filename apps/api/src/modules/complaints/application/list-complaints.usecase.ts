import type { ComplaintCategory } from '../domain/complaint-category';
import type {
  Complaint,
  ComplaintPriority,
  ComplaintStatus,
} from '../domain/complaint.entity';
import type { ComplaintRepository } from '../infrastructure/complaint.repository';

export interface ListComplaintsQuery {
  status?: ComplaintStatus;
  category?: ComplaintCategory;
  priority?: ComplaintPriority;
  wardNumber?: number;
  citizenId?: string;
  search?: string;
  page?: number;
  limit?: number;
}

export interface PaginatedResult<T> {
  items: T[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

export class ListComplaintsUseCase {
  constructor(private readonly repository: ComplaintRepository) {}

  async execute(query: ListComplaintsQuery = {}): Promise<PaginatedResult<Complaint>> {
    const page = Math.max(1, Math.floor(query.page ?? 1));
    const limit = Math.min(100, Math.max(1, Math.floor(query.limit ?? 20)));
    const search = query.search?.trim().toLowerCase();

    const all = await this.repository.findAll();
    const filtered = all
      .filter((c) => {
        if (query.status && c.status !== query.status) return false;
        if (query.category && c.category !== query.category) return false;
        if (query.priority && c.priority !== query.priority) return false;
        if (query.wardNumber !== undefined && c.wardNumber !== query.wardNumber) return false;
        if (query.citizenId && c.citizenId !== query.citizenId) return false;
        if (search) {
          const hay = `${c.complaintNumber} ${c.title} ${c.description}`.toLowerCase();
          if (!hay.includes(search)) return false;
        }
        return true;
      })
      .sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime());

    const total = filtered.length;
    const start = (page - 1) * limit;
    const items = filtered.slice(start, start + limit);

    return {
      items,
      total,
      page,
      limit,
      totalPages: Math.max(1, Math.ceil(total / limit)),
    };
  }
}
