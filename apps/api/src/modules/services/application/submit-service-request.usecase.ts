import { randomUUID } from 'node:crypto';
import {
  isValidServiceCategory,
  type ServiceCategory,
} from '../domain/service-category';
import {
  createServiceRequestEntity,
  type ServiceRequest,
} from '../domain/service-request.entity';
import type { ServiceRequestRepository } from '../infrastructure/service-request.repository';

export class ServiceValidationError extends Error {
  constructor(public readonly details: Record<string, string>) {
    super('Validation failed');
    this.name = 'ServiceValidationError';
  }
}

export class ServiceNotFoundError extends Error {
  constructor(message = 'Service request not found.') {
    super(message);
    this.name = 'ServiceNotFoundError';
  }
}

export interface RequestNumberGenerator {
  next(now?: Date): Promise<string>;
}

export class SequentialServiceNumberGenerator implements RequestNumberGenerator {
  private counters = new Map<number, number>();

  async next(now: Date = new Date()): Promise<string> {
    const year = now.getUTCFullYear();
    const seq = (this.counters.get(year) ?? 0) + 1;
    this.counters.set(year, seq);
    return `SRV-VGP-${year}-${String(seq).padStart(5, '0')}`;
  }
}

export interface SubmitServiceRequestInput {
  citizenId: string;
  category?: ServiceCategory;
  title: string;
  description: string;
  wardNumber: number;
}

export class SubmitServiceRequestUseCase {
  constructor(
    private readonly repository: ServiceRequestRepository,
    private readonly numberGenerator: RequestNumberGenerator = new SequentialServiceNumberGenerator(),
  ) {}

  async execute(input: Partial<SubmitServiceRequestInput>): Promise<ServiceRequest> {
    const errors: Record<string, string> = {};
    if (!input.citizenId?.trim()) errors.citizenId = 'citizenId is required.';
    if (!input.title || input.title.trim().length < 3 || input.title.trim().length > 160) {
      errors.title = 'Title must be between 3 and 160 characters.';
    }
    if (!input.description || input.description.trim().length < 10) {
      errors.description = 'Description must be at least 10 characters.';
    }
    if (!Number.isInteger(input.wardNumber) || (input.wardNumber ?? 0) < 1) {
      errors.wardNumber = 'Ward number must be a positive integer.';
    }
    if (input.category !== undefined && !isValidServiceCategory(input.category)) {
      errors.category = 'Invalid service category.';
    }
    if (Object.keys(errors).length > 0) throw new ServiceValidationError(errors);

    const requestNumber = await this.numberGenerator.next();
    const entity = createServiceRequestEntity({
      id: randomUUID(),
      requestNumber,
      citizenId: input.citizenId!.trim(),
      category: input.category ?? 'OTHER',
      title: input.title!.trim(),
      description: input.description!.trim(),
      wardNumber: input.wardNumber!,
    });
    return this.repository.create(entity);
  }
}
