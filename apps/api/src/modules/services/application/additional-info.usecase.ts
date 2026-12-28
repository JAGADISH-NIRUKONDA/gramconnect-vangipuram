import { randomUUID } from 'node:crypto';
import type { AdditionalInfoRequest } from '../domain/additional-info-request';
import type { AdditionalInfoRepository } from '../infrastructure/additional-info.repository';
import type { ServiceRequestRepository } from '../infrastructure/service-request.repository';
import {
  ServiceNotFoundError,
  ServiceValidationError,
} from './submit-service-request.usecase';

export interface RequestAdditionalInfoInput {
  serviceRequestId: string;
  requestedBy: string;
  message: string;
}

export interface SubmitAdditionalInfoInput {
  infoRequestId: string;
  citizenId: string;
  response: string;
  attachmentUrls?: string[];
}

export class RequestAdditionalInfoUseCase {
  constructor(
    private readonly serviceRepo: ServiceRequestRepository,
    private readonly infoRepo: AdditionalInfoRepository,
  ) {}

  async execute(
    input: Partial<RequestAdditionalInfoInput>,
  ): Promise<AdditionalInfoRequest> {
    const errors: Record<string, string> = {};
    if (!input.serviceRequestId?.trim()) errors.serviceRequestId = 'serviceRequestId is required.';
    if (!input.requestedBy?.trim()) errors.requestedBy = 'requestedBy is required.';
    if (!input.message || input.message.trim().length < 5) {
      errors.message = 'Message must be at least 5 characters.';
    }
    if (Object.keys(errors).length > 0) throw new ServiceValidationError(errors);

    const req = await this.serviceRepo.findById(input.serviceRequestId!.trim());
    if (!req) throw new ServiceNotFoundError();

    if (req.status !== 'SUBMITTED' && req.status !== 'UNDER_REVIEW') {
      throw new ServiceValidationError({
        status: `Cannot request additional info when status is ${req.status}.`,
      });
    }

    const now = new Date();
    await this.serviceRepo.update({
      ...req,
      status: 'INFO_REQUESTED',
      updatedAt: now,
    });

    return this.infoRepo.create({
      id: randomUUID(),
      serviceRequestId: req.id,
      requestedBy: input.requestedBy!.trim(),
      message: input.message!.trim(),
      response: null,
      attachmentUrls: [],
      respondedAt: null,
      createdAt: now,
    });
  }
}

export class SubmitAdditionalInfoUseCase {
  constructor(
    private readonly serviceRepo: ServiceRequestRepository,
    private readonly infoRepo: AdditionalInfoRepository,
  ) {}

  async execute(
    input: Partial<SubmitAdditionalInfoInput>,
  ): Promise<AdditionalInfoRequest> {
    const errors: Record<string, string> = {};
    if (!input.infoRequestId?.trim()) errors.infoRequestId = 'infoRequestId is required.';
    if (!input.citizenId?.trim()) errors.citizenId = 'citizenId is required.';
    if (!input.response || input.response.trim().length < 2) {
      errors.response = 'Response text is required.';
    }
    if (Object.keys(errors).length > 0) throw new ServiceValidationError(errors);

    const info = await this.infoRepo.findById(input.infoRequestId!.trim());
    if (!info) throw new ServiceNotFoundError('Additional info request not found.');
    if (info.respondedAt) {
      throw new ServiceValidationError({ infoRequestId: 'Already responded.' });
    }

    const serviceReq = await this.serviceRepo.findById(info.serviceRequestId);
    if (!serviceReq) throw new ServiceNotFoundError();
    if (serviceReq.citizenId !== input.citizenId!.trim()) {
      throw new ServiceValidationError({ citizenId: 'Only the owner can respond.' });
    }

    const now = new Date();
    const updatedInfo = await this.infoRepo.update({
      ...info,
      response: input.response!.trim(),
      attachmentUrls: (input.attachmentUrls ?? []).filter((u) => /^https?:\/\//i.test(u)),
      respondedAt: now,
    });

    if (serviceReq.status === 'INFO_REQUESTED') {
      await this.serviceRepo.update({
        ...serviceReq,
        status: 'UNDER_REVIEW',
        updatedAt: now,
      });
    }

    return updatedInfo;
  }
}
