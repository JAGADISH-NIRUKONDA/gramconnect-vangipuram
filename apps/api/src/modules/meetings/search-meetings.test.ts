import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  NO_MEETINGS_FOUND_MESSAGE,
  searchMeetingsByTitle,
} from './application/search-meetings.ts';

const SAMPLE_MEETINGS = [
  { id: '1', title: 'Annual Water Supply Review' },
  { id: '2', title: 'Road Repair Planning' },
  { id: '3', title: 'Ward 2 Water Committee' },
];

describe('Meeting Search', () => {
  it('filters meetings by title case-insensitively while typing', () => {
    const partial = searchMeetingsByTitle(SAMPLE_MEETINGS, 'wat');
    assert.equal(partial.items.length, 2);
    assert.equal(partial.message, null);

    const exact = searchMeetingsByTitle(SAMPLE_MEETINGS, 'road repair');
    assert.deepEqual(exact.items, [{ id: '2', title: 'Road Repair Planning' }]);
    assert.equal(exact.message, null);
  });

  it('returns all meetings for an empty query', () => {
    const res = searchMeetingsByTitle(SAMPLE_MEETINGS, '   ');
    assert.equal(res.items.length, 3);
    assert.equal(res.message, null);
  });

  it('returns a simple no-results message when nothing matches', () => {
    const res = searchMeetingsByTitle(SAMPLE_MEETINGS, 'electricity');
    assert.deepEqual(res.items, []);
    assert.equal(res.message, NO_MEETINGS_FOUND_MESSAGE);
  });
});
