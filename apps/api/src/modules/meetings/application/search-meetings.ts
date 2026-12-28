export interface SearchableMeeting {
  id: string;
  title: string;
}

export interface MeetingSearchResult<T extends SearchableMeeting> {
  items: T[];
  message: string | null;
}

export const NO_MEETINGS_FOUND_MESSAGE = 'No meetings found.';

export function searchMeetingsByTitle<T extends SearchableMeeting>(
  meetings: T[],
  query: string,
): MeetingSearchResult<T> {
  const normalized = query.trim().toLowerCase();
  const items = normalized
    ? meetings.filter((meeting) => meeting.title.toLowerCase().includes(normalized))
    : meetings;

  return {
    items,
    message: items.length === 0 ? NO_MEETINGS_FOUND_MESSAGE : null,
  };
}
