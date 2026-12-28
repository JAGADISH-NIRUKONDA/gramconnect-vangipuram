import type { MeetingMinutes } from '../domain/meeting-minutes.entity.ts';

export interface MeetingMinutesRepository {
  create(minutes: MeetingMinutes): Promise<MeetingMinutes>;
  findById(id: string): Promise<MeetingMinutes | null>;
  findByMeetingId(meetingId: string): Promise<MeetingMinutes | null>;
  update(minutes: MeetingMinutes): Promise<MeetingMinutes>;
}

export class InMemoryMeetingMinutesRepository implements MeetingMinutesRepository {
  private readonly items = new Map<string, MeetingMinutes>();

  async create(minutes: MeetingMinutes): Promise<MeetingMinutes> {
    this.items.set(minutes.id, minutes);
    return minutes;
  }

  async findById(id: string): Promise<MeetingMinutes | null> {
    return this.items.get(id) ?? null;
  }

  async findByMeetingId(meetingId: string): Promise<MeetingMinutes | null> {
    for (const minutes of this.items.values()) {
      if (minutes.meetingId === meetingId) return minutes;
    }
    return null;
  }

  async update(minutes: MeetingMinutes): Promise<MeetingMinutes> {
    this.items.set(minutes.id, minutes);
    return minutes;
  }
}
