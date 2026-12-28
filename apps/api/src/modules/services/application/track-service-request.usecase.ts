import { SERVICE_CATEGORIES } from '../domain/service-category';
import type { AdditionalInfoRequest } from '../domain/additional-info-request';
import type { ServiceRequestStatus } from '../domain/service-request.entity';
import type { AdditionalInfoRepository } from '../infrastructure/additional-info.repository';
import type { ServiceRequestRepository } from '../infrastructure/service-request.repository';
import { ServiceNotFoundError } from './submit-service-request.usecase';

export interface ServiceTrackingSummary {
  requestNumber: string;
  title: string;
  category: string;
  status: ServiceRequestStatus;
  estimatedDays: number;
  wardNumber: number;
  reviewerNote: string | null;
  pendingInfoRequests: AdditionalInfoRequest[];
  submittedAt: Date;
  lastUpdatedAt: Date;
}

export class TrackServiceRequestUseCase {
  constructor(
    private readonly serviceRepo: ServiceRequestRepository,
    private readonly infoRepo?: AdditionalInfoRepository,
  ) {}

  async execute(requestNumber: string): Promise<ServiceTrackingSummary> {
    const normalized = requestNumber.trim().toUpperCase();
    const found = await this.serviceRepo.findByNumber(normalized);
    if (!found) {
      throw new ServiceNotFoundError(`No service request found for ${normalized}.`);
    }

    const cat = SERVICE_CATEGORIES.find((c) => c.code === found.category);
    const allInfo = this.infoRepo
      ? await this.infoRepo.findByServiceRequestId(found.id)
      : [];

    return {
      requestNumber: found.requestNumber,
      title: found.title,
      category: found.category,
      status: found.status,
      estimatedDays: cat?.estimatedDays ?? 7,
      wardNumber: found.wardNumber,
      reviewerNote: found.reviewerNote,
      pendingInfoRequests: allInfo.filter((i) => !i.respondedAt),
      submittedAt: found.createdAt,
      lastUpdatedAt: found.updatedAt,
    };
  }
}
