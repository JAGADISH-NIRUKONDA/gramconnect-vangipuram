import type { ServiceRequestStatus } from './service-request.entity';

export interface ServiceStatusHistoryEntry {
  id: string;
  serviceRequestId: string;
  fromStatus: ServiceRequestStatus | null;
  toStatus: ServiceRequestStatus;
  actorId: string;
  note?: string | null;
  createdAt: Date;
}
