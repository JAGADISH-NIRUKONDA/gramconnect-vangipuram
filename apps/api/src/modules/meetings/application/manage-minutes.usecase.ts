import { randomUUID } from 'node:crypto';
import {
  MINUTES_AUTHORIZED_ROLES,
  MINUTES_STATUSES,
  createMeetingMinutesEntity,
  type ActionItem,
  type MeetingMinutes,
  type MinutesStatus,
} from '../domain/meeting-minutes.entity.ts';
import type { MeetingMinutesRepository } from '../infrastructure/meeting-minutes.repository.ts';

export class MinutesValidationError extends Error {
  readonly details: Record<string, string>;

  constructor(details: Record<string, string>) {
    super('Meeting minutes validation failed');
    this.name = 'MinutesValidationError';
    this.details = details;
  }
}

export class MinutesForbiddenError extends Error {
  constructor(message = 'Only authorized officials can manage meeting minutes.') {
    super(message);
    this.name = 'MinutesForbiddenError';
  }
}

export class MinutesNotFoundError extends Error {
  constructor(message = 'Meeting minutes not found.') {
    super(message);
    this.name = 'MinutesNotFoundError';
  }
}

export interface RecordMeetingMinutesInput {
  meetingId: string;
  meetingDate?: string;
  discussionSummary?: string;
  decisions?: string[];
  actionItems?: ActionItem[];
  status?: MinutesStatus;
  recordedBy?: string;
  authorRole?: string;
}

export interface UpdateMeetingMinutesInput {
  meetingId: string;
  minutesId: string;
  meetingDate?: string;
  discussionSummary?: string;
  decisions?: string[];
  actionItems?: ActionItem[];
  status?: MinutesStatus;
  authorRole?: string;
}

const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

function isValidDate(value: string): boolean {
  if (!DATE_RE.test(value)) return false;
  const parsed = new Date(`${value}T00:00:00.000Z`);
  return !Number.isNaN(parsed.getTime()) && parsed.toISOString().slice(0, 10) === value;
}

function assertAuthorized(authorRole?: string): void {
  if (
    authorRole !== undefined &&
    !(MINUTES_AUTHORIZED_ROLES as readonly string[]).includes(authorRole)
  ) {
    throw new MinutesForbiddenError();
  }
}

function validateActionItems(items: ActionItem[] | undefined): string | null {
  if (!Array.isArray(items)) return 'Action items must be an array.';
  for (let i = 0; i < items.length; i += 1) {
    const item = items[i];
    if (!item || typeof item.title !== 'string' || !item.title.trim()) {
      return `Action item ${i + 1} requires a title.`;
    }
    if (typeof item.responsiblePerson !== 'string' || !item.responsiblePerson.trim()) {
      return `Action item ${i + 1} requires a responsible person.`;
    }
  }
  return null;
}

export class RecordMeetingMinutesUseCase {
  private readonly repository: MeetingMinutesRepository;
  private readonly clock: () => Date;

  constructor(
    repository: MeetingMinutesRepository,
    clock: () => Date = () => new Date(),
  ) {
    this.repository = repository;
    this.clock = clock;
  }

  async execute(input: RecordMeetingMinutesInput): Promise<MeetingMinutes> {
    assertAuthorized(input.authorRole);

    const details: Record<string, string> = {};
    if (typeof input.meetingId !== 'string' || !input.meetingId.trim()) {
      details.meetingId = 'Linked meeting ID is required.';
    }
    if (typeof input.recordedBy !== 'string' || !input.recordedBy.trim()) {
      details.recordedBy = 'Authorized official identifier is required.';
    }
    if (typeof input.meetingDate !== 'string' || !isValidDate(input.meetingDate.trim())) {
      details.meetingDate = 'Valid meeting date (YYYY-MM-DD) is required.';
    }
    if (typeof input.discussionSummary !== 'string' || !input.discussionSummary.trim()) {
      details.discussionSummary = 'Discussion summary is required.';
    }
    if (!Array.isArray(input.decisions) || input.decisions.length === 0) {
      details.decisions = 'At least one decision is required.';
    } else if (input.decisions.some((d) => typeof d !== 'string' || !d.trim())) {
      details.decisions = 'Decisions must be non-empty strings.';
    }
    if (input.actionItems !== undefined) {
      const actionErr = validateActionItems(input.actionItems);
      if (actionErr) details.actionItems = actionErr;
    }
    if (input.status !== undefined && !MINUTES_STATUSES.includes(input.status)) {
      details.status = `Status must be one of: ${MINUTES_STATUSES.join(', ')}.`;
    }

    if (Object.keys(details).length > 0) {
      throw new MinutesValidationError(details);
    }

    const minutes = createMeetingMinutesEntity(
      {
        id: randomUUID(),
        meetingId: input.meetingId,
        meetingDate: input.meetingDate!,
        discussionSummary: input.discussionSummary!,
        decisions: input.decisions!,
        actionItems: input.actionItems ?? [],
        status: input.status ?? 'DRAFT',
        recordedBy: input.recordedBy!,
      },
      this.clock(),
    );

    return this.repository.create(minutes);
  }
}

export class UpdateMeetingMinutesUseCase {
  private readonly repository: MeetingMinutesRepository;
  private readonly clock: () => Date;

  constructor(
    repository: MeetingMinutesRepository,
    clock: () => Date = () => new Date(),
  ) {
    this.repository = repository;
    this.clock = clock;
  }

  async execute(input: UpdateMeetingMinutesInput): Promise<MeetingMinutes> {
    assertAuthorized(input.authorRole);

    const existing = await this.repository.findById(input.minutesId);
    if (!existing || existing.meetingId !== input.meetingId) {
      throw new MinutesNotFoundError();
    }

    const details: Record<string, string> = {};
    if (
      input.meetingDate !== undefined &&
      (typeof input.meetingDate !== 'string' || !isValidDate(input.meetingDate.trim()))
    ) {
      details.meetingDate = 'Valid meeting date (YYYY-MM-DD) is required.';
    }
    if (
      input.discussionSummary !== undefined &&
      (typeof input.discussionSummary !== 'string' || !input.discussionSummary.trim())
    ) {
      details.discussionSummary = 'Discussion summary cannot be empty.';
    }
    if (input.decisions !== undefined) {
      if (!Array.isArray(input.decisions) || input.decisions.length === 0) {
        details.decisions = 'At least one decision is required.';
      } else if (input.decisions.some((d) => typeof d !== 'string' || !d.trim())) {
        details.decisions = 'Decisions must be non-empty strings.';
      }
    }
    if (input.actionItems !== undefined) {
      const actionErr = validateActionItems(input.actionItems);
      if (actionErr) details.actionItems = actionErr;
    }
    if (input.status !== undefined && !MINUTES_STATUSES.includes(input.status)) {
      details.status = `Status must be one of: ${MINUTES_STATUSES.join(', ')}.`;
    }

    if (Object.keys(details).length > 0) {
      throw new MinutesValidationError(details);
    }

    const updated: MeetingMinutes = {
      ...existing,
      meetingDate:
        input.meetingDate !== undefined ? input.meetingDate.trim() : existing.meetingDate,
      discussionSummary:
        input.discussionSummary !== undefined
          ? input.discussionSummary.trim()
          : existing.discussionSummary,
      decisions:
        input.decisions !== undefined
          ? input.decisions.map((d) => d.trim())
          : existing.decisions,
      actionItems:
        input.actionItems !== undefined
          ? input.actionItems.map((item) => ({
              title: item.title.trim(),
              responsiblePerson: item.responsiblePerson.trim(),
              dueDate: item.dueDate?.trim() || null,
            }))
          : existing.actionItems,
      status: input.status ?? existing.status,
      updatedAt: this.clock(),
    };

    return this.repository.update(updated);
  }
}

export class GetMeetingMinutesUseCase {
  private readonly repository: MeetingMinutesRepository;

  constructor(repository: MeetingMinutesRepository) {
    this.repository = repository;
  }

  async execute(meetingId: string): Promise<MeetingMinutes> {
    const minutes = await this.repository.findByMeetingId(meetingId);
    if (!minutes) {
      throw new MinutesNotFoundError(`No minutes recorded for meeting: ${meetingId}`);
    }
    return minutes;
  }
}
