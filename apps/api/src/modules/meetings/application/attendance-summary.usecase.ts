import {
  ATTENDANCE_STATUSES,
  computeAttendanceSummary,
  type AttendanceStatus,
  type AttendanceSummary,
} from '../domain/meeting-attendance.entity.ts';
import type { MeetingAttendanceRepository } from '../infrastructure/meeting-attendance.repository.ts';

export class AttendanceValidationError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'AttendanceValidationError';
  }
}

export class GetAttendanceSummaryUseCase {
  private readonly repository: MeetingAttendanceRepository;

  constructor(repository: MeetingAttendanceRepository) {
    this.repository = repository;
  }

  async execute(meetingId: string): Promise<AttendanceSummary> {
    const records = await this.repository.findByMeetingId(meetingId);
    return computeAttendanceSummary(meetingId, records);
  }
}

export class SetAttendanceStatusUseCase {
  private readonly repository: MeetingAttendanceRepository;
  private readonly clock: () => Date;

  constructor(
    repository: MeetingAttendanceRepository,
    clock: () => Date = () => new Date(),
  ) {
    this.repository = repository;
    this.clock = clock;
  }

  async execute(input: {
    meetingId: string;
    participantId: string;
    status: AttendanceStatus;
  }): Promise<AttendanceSummary> {
    if (!input.meetingId?.trim()) {
      throw new AttendanceValidationError('Meeting ID is required.');
    }
    if (!input.participantId?.trim()) {
      throw new AttendanceValidationError('Participant ID is required.');
    }
    if (!ATTENDANCE_STATUSES.includes(input.status)) {
      throw new AttendanceValidationError(
        `Status must be one of: ${ATTENDANCE_STATUSES.join(', ')}.`,
      );
    }

    await this.repository.save({
      meetingId: input.meetingId.trim(),
      participantId: input.participantId.trim(),
      status: input.status,
      updatedAt: this.clock(),
    });

    const records = await this.repository.findByMeetingId(input.meetingId.trim());
    return computeAttendanceSummary(input.meetingId.trim(), records);
  }
}
