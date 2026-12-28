import type { ServiceStatusHistoryEntry } from '../domain/service-status-history';
import type { ServiceRequestRepository } from '../infrastructure/service-request.repository';
import type { ServiceStatusHistoryRepository } from '../infrastructure/service-status-history.repository';
import { ServiceNotFoundError } from './submit-service-request.usecase';

export class GetServiceHistoryUseCase {
  constructor(
    private readonly serviceRepo: ServiceRequestRepository,
    private readonly historyRepo: ServiceStatusHistoryRepository,
  ) {}

  async execute(serviceRequestId: string): Promise<ServiceStatusHistoryEntry[]> {
    const found = await this.serviceRepo.findById(serviceRequestId);
    if (!found) throw new ServiceNotFoundError();
    return this.historyRepo.findByServiceRequestId(found.id);
  }
}
