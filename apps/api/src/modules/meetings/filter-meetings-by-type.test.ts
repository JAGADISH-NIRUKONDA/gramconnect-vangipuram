import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  MEETING_TYPE_FILTER_OPTIONS,
  NO_MATCHING_MEETINGS_MESSAGE,
  filterMeetingsByType,
} from './application/filter-meetings-by-type.ts';

const SAMPLE_MEETINGS = [
  { id: '1', meetingType: 'REGULAR' },
  { id: '2', meetingType: 'SPECIAL' },
  { id: '3', meetingType: 'WARD_SABHA' },
];

describe('Meeting Type Filter', () => {
  it('includes an All option in the dropdown options', () => {
    assert.deepEqual(MEETING_TYPE_FILTER_OPTIONS[0], { value: 'ALL', label: 'All' });
  });

  it('returns all meetings when ALL is selected', () => {
    const res = filterMeetingsByType(SAMPLE_MEETINGS, 'ALL');
    assert.equal(res.items.length, 3);
    assert.equal(res.message, null);
  });

  it('filters meetings by the selected meeting type', () => {
    const res = filterMeetingsByType(SAMPLE_MEETINGS, 'SPECIAL');
    assert.deepEqual(res.items, [{ id: '2', meetingType: 'SPECIAL' }]);
    assert.equal(res.message, null);
  });

  it('returns an empty state message when no meetings match', () => {
    const res = filterMeetingsByType(SAMPLE_MEETINGS, 'EMERGENCY');
    assert.deepEqual(res.items, []);
    assert.equal(res.message, NO_MATCHING_MEETINGS_MESSAGE);
  });
});
