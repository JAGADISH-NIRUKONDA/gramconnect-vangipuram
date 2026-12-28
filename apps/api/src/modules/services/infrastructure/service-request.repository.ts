import type { ServiceRequest } from '../domain/service-request.entity';

export interface ServiceRequestRepository {
  create(request: ServiceRequest): Promise<ServiceRequest>;
  update(request: ServiceRequest): Promise<ServiceRequest>;
  findById(id: string): Promise<ServiceRequest | null>;
  findByNumber(requestNumber: string): Promise<ServiceRequest | null>;
  findAll(): Promise<ServiceRequest[]>;
}

export class InMemoryServiceRequestRepository implements ServiceRequestRepository {
  private readonly items = new Map<string, ServiceRequest>();

  async create(request: ServiceRequest): Promise<ServiceRequest> {
    this.items.set(request.id, { ...request });
    return { ...request };
  }

  async update(request: ServiceRequest): Promise<ServiceRequest> {
    this.items.set(request.id, { ...request });
    return { ...request };
  }

  async findById(id: string): Promise<ServiceRequest | null> {
    const found = this.items.get(id);
    return found ? { ...found } : null;
  }

  async findByNumber(requestNumber: string): Promise<ServiceRequest | null> {
    for (const item of this.items.values()) {
      if (item.requestNumber === requestNumber) return { ...item };
    }
    return null;
  }

  async findAll(): Promise<ServiceRequest[]> {
    return Array.from(this.items.values()).map((r) => ({ ...r }));
  }
}
