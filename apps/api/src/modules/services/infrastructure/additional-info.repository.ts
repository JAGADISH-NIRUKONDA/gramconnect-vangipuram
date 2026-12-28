import type { AdditionalInfoRequest } from '../domain/additional-info-request';

export interface AdditionalInfoRepository {
  create(item: AdditionalInfoRequest): Promise<AdditionalInfoRequest>;
  update(item: AdditionalInfoRequest): Promise<AdditionalInfoRequest>;
  findById(id: string): Promise<AdditionalInfoRequest | null>;
  findByServiceRequestId(serviceRequestId: string): Promise<AdditionalInfoRequest[]>;
}

export class InMemoryAdditionalInfoRepository implements AdditionalInfoRepository {
  private readonly items = new Map<string, AdditionalInfoRequest>();

  async create(item: AdditionalInfoRequest): Promise<AdditionalInfoRequest> {
    const copy = { ...item, attachmentUrls: [...item.attachmentUrls] };
    this.items.set(copy.id, copy);
    return { ...copy, attachmentUrls: [...copy.attachmentUrls] };
  }

  async update(item: AdditionalInfoRequest): Promise<AdditionalInfoRequest> {
    const copy = { ...item, attachmentUrls: [...item.attachmentUrls] };
    this.items.set(copy.id, copy);
    return { ...copy, attachmentUrls: [...copy.attachmentUrls] };
  }

  async findById(id: string): Promise<AdditionalInfoRequest | null> {
    const found = this.items.get(id);
    return found ? { ...found, attachmentUrls: [...found.attachmentUrls] } : null;
  }

  async findByServiceRequestId(
    serviceRequestId: string,
  ): Promise<AdditionalInfoRequest[]> {
    return Array.from(this.items.values())
      .filter((i) => i.serviceRequestId === serviceRequestId)
      .sort((a, b) => a.createdAt.getTime() - b.createdAt.getTime())
      .map((i) => ({ ...i, attachmentUrls: [...i.attachmentUrls] }));
  }
}
