export type MeetingBadgeStatus = 'SCHEDULED' | 'COMPLETED' | 'CANCELLED';

export interface MeetingStatusBadge {
  status: MeetingBadgeStatus | 'UNKNOWN';
  label: string;
  className: string;
}

const BADGE_MAP: Record<string, MeetingStatusBadge> = {
  SCHEDULED: {
    status: 'SCHEDULED',
    label: 'Scheduled',
    className: 'badge badge-info',
  },
  COMPLETED: {
    status: 'COMPLETED',
    label: 'Completed',
    className: 'badge badge-success',
  },
  CANCELLED: {
    status: 'CANCELLED',
    label: 'Cancelled',
    className: 'badge badge-danger',
  },
};

const DEFAULT_BADGE: MeetingStatusBadge = {
  status: 'UNKNOWN',
  label: 'Unknown',
  className: 'badge badge-neutral',
};

export function getMeetingStatusBadge(status?: string | null): MeetingStatusBadge {
  if (!status || typeof status !== 'string') {
    return DEFAULT_BADGE;
  }
  return BADGE_MAP[status.trim().toUpperCase()] ?? DEFAULT_BADGE;
}
