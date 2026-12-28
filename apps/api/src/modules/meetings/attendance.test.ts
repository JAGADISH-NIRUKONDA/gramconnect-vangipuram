import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  GetAttendanceSummaryUseCase,
  InMemoryMeetingAttendanceRepository,
  MeetingAttendanceController,
  SetAttendanceStatusUseCase,
} from './index.ts';

function setup() {
  const repository = new InMemoryMeetingAttendanceRepository();
  const controller = new MeetingAttendanceController(
    new GetAttendanceSummaryUseCase(repository),
    new SetAttendanceStatusUseCase(repository, () => new Date('2026-12-28T10:00:00.000Z')),
  );
  return { controller };
}

describe('Meeting Attendance Count', () => {
  it('displays total registered, present, absent and pending counts and updates on change', async () => {
    const { controller } = setup();

    await controller.updateAttendance({
      params: { id: 'meeting-1', participantId: 'p1' },
      body: { status: 'PRESENT' },
    });
    await controller.updateAttendance({
      params: { id: 'meeting-1', participantId: 'p2' },
      body: { status: 'ABSENT' },
    });
    const afterRegister = await controller.updateAttendance({
      params: { id: 'meeting-1', participantId: 'p3' },
      body: { status: 'PENDING' },
    });

    assert.equal(afterRegister.status, 200);
    assert.deepEqual((afterRegister.body as { data: unknown }).data, {
      meetingId: 'meeting-1',
      totalRegistered: 3,
      presentCount: 1,
      absentCount: 1,
      pendingCount: 1,
    });

    await controller.updateAttendance({
      params: { id: 'meeting-1', participantId: 'p3' },
      body: { status: 'PRESENT' },
    });

    const summary = await controller.getSummary({ params: { id: 'meeting-1' } });
    assert.equal(summary.status, 200);
    assert.deepEqual((summary.body as { data: unknown }).data, {
      meetingId: 'meeting-1',
      totalRegistered: 3,
      presentCount: 2,
      absentCount: 1,
      pendingCount: 0,
    });
  });

  it('rejects invalid attendance status with 400', async () => {
    const { controller } = setup();

    const res = await controller.updateAttendance({
      params: { id: 'meeting-1', participantId: 'p1' },
      body: { status: 'LATE' as 'PRESENT' },
    });

    assert.equal(res.status, 400);
    assert.equal((res.body as { error: string }).error, 'VALIDATION_ERROR');
  });
});
