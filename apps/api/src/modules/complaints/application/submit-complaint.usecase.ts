import { randomUUID } from 'node:crypto';
import {
  isValidComplaintCategory,
  type ComplaintCategory,
} from '../domain/complaint-category';
import {
  SequentialComplaintNumberGenerator,
  type ComplaintNumberGenerator,
} from '../domain/complaint-number';
import {
  createComplaintEntity,
  type Complaint,
  type ComplaintPriority,
} from '../domain/complaint.entity';
import type { ComplaintRepository } from '../infrastructure/complaint.repository';

export interface SubmitComplaintInput {
  title: string;
  description: string;
  category?: ComplaintCategory;
  wardNumber: number;
  location?: string | null;
  citizenId: string;
  priority?: ComplaintPriority;
}

export class ValidationError extends Error {
  constructor(public readonly details: Record<string, string>) {
    super('Validation failed');
    this.name = 'ValidationError';
  }
}

const VALID_PRIORITIES = new Set<ComplaintPriority>([
  'LOW',
  'MEDIUM',
  'HIGH',
  'CRITICAL',
]);

export function validateSubmitComplaintInput(
  input: Partial<SubmitComplaintInput>,
): SubmitComplaintInput {
  const errors: Record<string, string> = {};

  if (!input.title || input.title.trim().length < 3 || input.title.trim().length > 160) {
    errors.title = 'Title must be between 3 and 160 characters.';
  }
  if (!input.description || input.description.trim().length < 10) {
    errors.description = 'Description must be at least 10 characters.';
  }
  if (!Number.isInteger(input.wardNumber) || (input.wardNumber ?? 0) < 1) {
    errors.wardNumber = 'Ward number must be a positive integer.';
  }
  if (!input.citizenId || input.citizenId.trim().length === 0) {
    errors.citizenId = 'citizenId is required.';
  }
  if (input.priority !== undefined && !VALID_PRIORITIES.has(input.priority)) {
    errors.priority = 'Invalid priority value.';
  }
  if (input.category !== undefined && !isValidComplaintCategory(input.category)) {
    errors.category = 'Invalid complaint category.';
  }

  if (Object.keys(errors).length > 0) {
    throw new ValidationError(errors);
  }

  return {
    title: input.title!.trim(),
    description: input.description!.trim(),
    category: input.category ?? 'OTHER',
    wardNumber: input.wardNumber!,
    location: input.location?.trim() || null,
    citizenId: input.citizenId!.trim(),
    priority: input.priority ?? 'MEDIUM',
  };
}

export class SubmitComplaintUseCase {
  constructor(
    private readonly repository: ComplaintRepository,
    private readonly numberGenerator: ComplaintNumberGenerator = new SequentialComplaintNumberGenerator(),
  ) {}

  async execute(rawInput: Partial<SubmitComplaintInput>): Promise<Complaint> {
    const input = validateSubmitComplaintInput(rawInput);
    const complaintNumber = await this.numberGenerator.next();
    const complaint = createComplaintEntity({
      id: randomUUID(),
      complaintNumber,
      title: input.title,
      description: input.description,
      category: input.category,
      wardNumber: input.wardNumber,
      location: input.location,
      citizenId: input.citizenId,
      priority: input.priority,
    });
    return this.repository.create(complaint);
  }
}
