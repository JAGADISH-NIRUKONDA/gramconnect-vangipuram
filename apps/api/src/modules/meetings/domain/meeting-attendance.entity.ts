export type AttendanceStatus = 'PRESENT' | 'ABSENT' | 'PENDING';

export const ATTENDANCE_STATUSES: readonly AttendanceStatus[] = [
  'PRESENT',
  'ABSENT',
  'PENDING',
] as const;

export interface MeetingAttendanceRecord {
  meetingId: string;
  participantId: string;
  status: AttendanceStatus;
  updatedAt: Date;
}

export interface AttendanceSummary {
  meetingId: string;
  totalRegistered: number;
  presentCount: number;
  absentCount: number;
  pendingCount: number;
}

export function computeAttendanceSummary(
  meetingId: string,
  records: MeetingAttendanceRecord[],
): AttendanceSummary {
  let presentCount = 0;
  let absentCount = 0;
  let pendingCount = 0;

  for (const record of records) {
    if (record.status === 'PRESENT') presentCount += 1;
    else if (record.status === 'ABSENT') absentCount += 1;
    else pendingCount += 1;
  }

  return {
    meetingId,
    totalRegistered: records.length,
    presentCount,
    absentCount,
    pendingCount,
  };
}
