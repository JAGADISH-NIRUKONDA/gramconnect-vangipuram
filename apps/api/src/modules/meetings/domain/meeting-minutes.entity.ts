export type MinutesStatus = 'DRAFT' | 'PUBLISHED';

export const MINUTES_STATUSES: readonly MinutesStatus[] = [
  'DRAFT',
  'PUBLISHED',
] as const;

export const MINUTES_AUTHORIZED_ROLES = [
  'PANCHAYAT_SECRETARY',
  'SARPANCH',
  'ADMIN',
  'WARD_MEMBER',
] as const;

export interface ActionItem {
  title: string;
  responsiblePerson: string;
  dueDate?: string | null;
}

export interface MeetingMinutes {
  id: string;
  meetingId: string;
  meetingDate: string;
  discussionSummary: string;
  decisions: string[];
  actionItems: ActionItem[];
  status: MinutesStatus;
  recordedBy: string;
  createdAt: Date;
  updatedAt: Date;
}

export interface CreateMeetingMinutesRecord {
  id: string;
  meetingId: string;
  meetingDate: string;
  discussionSummary: string;
  decisions: string[];
  actionItems: ActionItem[];
  status?: MinutesStatus;
  recordedBy: string;
}

export function createMeetingMinutesEntity(
  input: CreateMeetingMinutesRecord,
  now: Date = new Date(),
): MeetingMinutes {
  return {
    id: input.id,
    meetingId: input.meetingId.trim(),
    meetingDate: input.meetingDate.trim(),
    discussionSummary: input.discussionSummary.trim(),
    decisions: input.decisions.map((d) => d.trim()),
    actionItems: input.actionItems.map((item) => ({
      title: item.title.trim(),
      responsiblePerson: item.responsiblePerson.trim(),
      dueDate: item.dueDate?.trim() || null,
    })),
    status: input.status ?? 'DRAFT',
    recordedBy: input.recordedBy.trim(),
    createdAt: now,
    updatedAt: now,
  };
}
