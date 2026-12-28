export type MeetingTypeValue = 'REGULAR' | 'SPECIAL' | 'EMERGENCY' | 'WARD_SABHA';
export type MeetingTypeFilterOption = 'ALL' | MeetingTypeValue;

export interface MeetingTypeDropdownOption {
  value: MeetingTypeFilterOption;
  label: string;
}

export const MEETING_TYPE_FILTER_OPTIONS: readonly MeetingTypeDropdownOption[] = [
  { value: 'ALL', label: 'All' },
  { value: 'REGULAR', label: 'Regular' },
  { value: 'SPECIAL', label: 'Special' },
  { value: 'EMERGENCY', label: 'Emergency' },
  { value: 'WARD_SABHA', label: 'Ward Sabha' },
] as const;

export interface TypedMeeting {
  id: string;
  meetingType: string;
}

export interface MeetingTypeFilterResult<T extends TypedMeeting> {
  items: T[];
  message: string | null;
}

export const NO_MATCHING_MEETINGS_MESSAGE =
  'No meetings match the selected meeting type.';

export function filterMeetingsByType<T extends TypedMeeting>(
  meetings: T[],
  selectedType: string = 'ALL',
): MeetingTypeFilterResult<T> {
  const normalized = selectedType.trim().toUpperCase();
  const items =
    !normalized || normalized === 'ALL'
      ? meetings
      : meetings.filter((meeting) => meeting.meetingType.toUpperCase() === normalized);

  return {
    items,
    message: items.length === 0 ? NO_MATCHING_MEETINGS_MESSAGE : null,
  };
}
