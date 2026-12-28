import type { ServiceCategory } from '../domain/service-category';
import type {
  ServiceRequest,
  ServiceRequestStatus,
} from '../domain/service-request.entity';
import type { ServiceRequestRepository } from '../infrastructure/service-request.repository';

export interface ListServiceRequestsQuery {
  status?: ServiceRequestStatus;
  category?: ServiceCategory;
  wardNumber?: number;
  citizenId?: string;
  assignedStaffId?: string;
  search?: string;
  page?: number;
  limit?: number;
}

export interface ServicePaginatedResult<T> {
  items: T[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

export class ListServiceRequestsUseCase {
  constructor(private readonly repository: ServiceRequestRepository) {}

  async execute(
    query: ListServiceRequestsQuery = {},
  ): Promise<ServicePaginatedResult<ServiceRequest>> {
    const page = Math.max(1, Math.floor(query.page ?? 1));
    const limit = Math.min(100, Math.max(1, Math.floor(query.limit ?? 20)));
    const search = query.search?.trim().toLowerCase();

    const all = await this.repository.findAll();
    const filtered = all
      .filter((r) => {
        if (query.status && r.status !== query.status) return false;
        if (query.category && r.category !== query.category) return false;
        if (query.wardNumber !== undefined && r.wardNumber !== query.wardNumber) return false;
        if (query.citizenId && r.citizenId !== query.citizenId) return false;
        if (query.assignedStaffId && r.assignedStaffId !== query.assignedStaffId) return false;
        if (search) {
          const hay = `${r.requestNumber} ${r.title} ${r.description}`.toLowerCase();
          if (!hay.includes(search)) return false;
        }
        return true;
      })
      .sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime());

    const total = filtered.length;
    const start = (page - 1) * limit;
    return {
      items: filtered.slice(start, start + limit),
      total,
      page,
      limit,
      totalPages: Math.max(1, Math.ceil(total / limit)),
    };
  }
}
