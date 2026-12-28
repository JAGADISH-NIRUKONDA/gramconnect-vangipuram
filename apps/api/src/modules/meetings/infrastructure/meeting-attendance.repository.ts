import type { MeetingAttendanceRecord } from '../domain/meeting-attendance.entity.ts';

export interface MeetingAttendanceRepository {
  save(record: MeetingAttendanceRecord): Promise<MeetingAttendanceRecord>;
  findByMeetingId(meetingId: string): Promise<MeetingAttendanceRecord[]>;
}

export class InMemoryMeetingAttendanceRepository implements MeetingAttendanceRepository {
  private readonly records = new Map<string, MeetingAttendanceRecord>();

  private key(meetingId: string, participantId: string): string {
    return `${meetingId}::${participantId}`;
  }

  async save(record: MeetingAttendanceRecord): Promise<MeetingAttendanceRecord> {
    this.records.set(this.key(record.meetingId, record.participantId), record);
    return record;
  }

  async findByMeetingId(meetingId: string): Promise<MeetingAttendanceRecord[]> {
    const result: MeetingAttendanceRecord[] = [];
    for (const record of this.records.values()) {
      if (record.meetingId === meetingId) result.push(record);
    }
    return result;
  }
}
