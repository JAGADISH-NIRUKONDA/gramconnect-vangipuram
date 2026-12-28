import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { getMeetingStatusBadge } from './domain/meeting-status-badge.ts';

describe('Meeting Status Badges', () => {
  it('returns Scheduled, Completed and Cancelled badges with consistent styling', () => {
    assert.deepEqual(getMeetingStatusBadge('SCHEDULED'), {
      status: 'SCHEDULED',
      label: 'Scheduled',
      className: 'badge badge-info',
    });
    assert.deepEqual(getMeetingStatusBadge('COMPLETED'), {
      status: 'COMPLETED',
      label: 'Completed',
      className: 'badge badge-success',
    });
    assert.deepEqual(getMeetingStatusBadge('CANCELLED'), {
      status: 'CANCELLED',
      label: 'Cancelled',
      className: 'badge badge-danger',
    });
  });

  it('handles missing or unknown status gracefully', () => {
    for (const value of [undefined, null, '', '   ', 'OTHER']) {
      assert.deepEqual(getMeetingStatusBadge(value), {
        status: 'UNKNOWN',
        label: 'Unknown',
        className: 'badge badge-neutral',
      });
    }
  });
});
