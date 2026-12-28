import type { ServiceStatusHistoryEntry } from '../domain/service-status-history';

export interface ServiceStatusHistoryRepository {
  append(entry: ServiceStatusHistoryEntry): Promise<ServiceStatusHistoryEntry>;
  findByServiceRequestId(
    serviceRequestId: string,
  ): Promise<ServiceStatusHistoryEntry[]>;
}

export class InMemoryServiceStatusHistoryRepository
  implements ServiceStatusHistoryRepository
{
  private readonly items: ServiceStatusHistoryEntry[] = [];

  async append(
    entry: ServiceStatusHistoryEntry,
  ): Promise<ServiceStatusHistoryEntry> {
    const copy = { ...entry };
    this.items.push(copy);
    return { ...copy };
  }

  async findByServiceRequestId(
    serviceRequestId: string,
  ): Promise<ServiceStatusHistoryEntry[]> {
    return this.items
      .filter((e) => e.serviceRequestId === serviceRequestId)
      .sort((a, b) => a.createdAt.getTime() - b.createdAt.getTime())
      .map((e) => ({ ...e }));
  }
}
