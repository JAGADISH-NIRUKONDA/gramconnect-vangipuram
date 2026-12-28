import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  GetMeetingMinutesUseCase,
  InMemoryMeetingMinutesRepository,
  MeetingMinutesController,
  RecordMeetingMinutesUseCase,
  UpdateMeetingMinutesUseCase,
} from './index.ts';

function setup() {
  const now = () => new Date('2026-12-28T10:00:00.000Z');
  const repository = new InMemoryMeetingMinutesRepository();
  const controller = new MeetingMinutesController(
    new RecordMeetingMinutesUseCase(repository, now),
    new UpdateMeetingMinutesUseCase(repository, now),
    new GetMeetingMinutesUseCase(repository),
  );
  return { controller };
}

describe('Meeting Minutes Management', () => {
  it('records draft minutes, updates to published, and retrieves them for the meeting', async () => {
    const { controller } = setup();

    const recorded = await controller.record({
      params: { id: 'meeting-1' },
      authUserId: 'official-1',
      authUserRole: 'PANCHAYAT_SECRETARY',
      body: {
        meetingDate: '2026-12-28',
        discussionSummary: 'Reviewed drinking water pipeline status across wards.',
        decisions: ['Approve Ward 2 pipeline repair budget'],
        actionItems: [
          { title: 'Issue work order', responsiblePerson: 'Assistant Engineer', dueDate: '2027-01-05' },
        ],
      },
    });

    assert.equal(recorded.status, 201);
    const created = (recorded.body as { data: { id: string; status: string }; message: string });
    assert.equal(created.data.status, 'DRAFT');
    assert.equal(created.message, 'Meeting minutes recorded successfully.');

    const updated = await controller.update({
      params: { id: 'meeting-1', minutesId: created.data.id },
      authUserRole: 'SARPANCH',
      body: {
        status: 'PUBLISHED',
        decisions: ['Approve Ward 2 pipeline repair budget', 'Schedule next review in February'],
      },
    });

    assert.equal(updated.status, 200);
    assert.equal((updated.body as { data: { status: string; decisions: string[] } }).data.status, 'PUBLISHED');
    assert.equal((updated.body as { data: { decisions: string[] } }).data.decisions.length, 2);

    const fetched = await controller.getByMeeting({ params: { id: 'meeting-1' } });
    assert.equal(fetched.status, 200);
    assert.equal((fetched.body as { data: { id: string } }).data.id, created.data.id);
  });

  it('rejects unauthorized roles with 403', async () => {
    const { controller } = setup();

    const res = await controller.record({
      params: { id: 'meeting-1' },
      authUserId: 'citizen-1',
      authUserRole: 'CITIZEN',
      body: {
        meetingDate: '2026-12-28',
        discussionSummary: 'Attempted unauthorized minutes',
        decisions: ['None'],
      },
    });

    assert.equal(res.status, 403);
    assert.equal((res.body as { error: string }).error, 'FORBIDDEN');
  });

  it('validates required fields and action items', async () => {
    const { controller } = setup();

    const res = await controller.record({
      params: { id: 'meeting-1' },
      authUserId: 'official-1',
      authUserRole: 'ADMIN',
      body: {
        meetingDate: '2026-02-30',
        discussionSummary: '  ',
        decisions: [],
        actionItems: [{ title: 'Follow up', responsiblePerson: '' }],
        status: 'ARCHIVED' as 'DRAFT',
      },
    });

    assert.equal(res.status, 400);
    const details = (res.body as { details: Record<string, string> }).details;
    assert.ok(details.meetingDate);
    assert.ok(details.discussionSummary);
    assert.ok(details.decisions);
    assert.ok(details.actionItems);
    assert.ok(details.status);
  });
});
