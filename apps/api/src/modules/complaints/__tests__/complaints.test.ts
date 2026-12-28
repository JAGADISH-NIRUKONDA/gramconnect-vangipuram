import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  AddComplaintAttachmentUseCase,
  AddComplaintCommentUseCase,
  AssignComplaintUseCase,
  EscalateComplaintUseCase,
  GetComplaintHistoryUseCase,
  InMemoryComplaintAttachmentRepository,
  InMemoryComplaintCommentRepository,
  InMemoryComplaintFeedbackRepository,
  InMemoryComplaintHistoryRepository,
  InMemoryComplaintRepository,
  isComplaintSlaBreached,
  ListComplaintCommentsUseCase,
  ListComplaintsUseCase,
  ReassignComplaintUseCase,
  SubmitComplaintFeedbackUseCase,
  SubmitComplaintUseCase,
  UpdateComplaintPriorityUseCase,
  UpdateComplaintStatusUseCase,
} from '../index';

describe('Complaints module (PR081-PR094)', () => {
  function setup() {
    const complaintRepo = new InMemoryComplaintRepository();
    const attachmentRepo = new InMemoryComplaintAttachmentRepository();
    const historyRepo = new InMemoryComplaintHistoryRepository();
    const commentRepo = new InMemoryComplaintCommentRepository();
    const feedbackRepo = new InMemoryComplaintFeedbackRepository();

    return {
      complaintRepo,
      submit: new SubmitComplaintUseCase(complaintRepo),
      addAttachment: new AddComplaintAttachmentUseCase(complaintRepo, attachmentRepo),
      list: new ListComplaintsUseCase(complaintRepo),
      assign: new AssignComplaintUseCase(complaintRepo, historyRepo),
      updateStatus: new UpdateComplaintStatusUseCase(complaintRepo, historyRepo),
      getHistory: new GetComplaintHistoryUseCase(complaintRepo, historyRepo),
      updatePriority: new UpdateComplaintPriorityUseCase(complaintRepo, historyRepo),
      addComment: new AddComplaintCommentUseCase(complaintRepo, commentRepo, historyRepo),
      listComments: new ListComplaintCommentsUseCase(complaintRepo, commentRepo),
      reassign: new ReassignComplaintUseCase(complaintRepo, historyRepo),
      escalate: new EscalateComplaintUseCase(complaintRepo, historyRepo),
      submitFeedback: new SubmitComplaintFeedbackUseCase(complaintRepo, feedbackRepo, historyRepo),
    };
  }

  it('submits complaints with unique numbers and supports listing filters', async () => {
    const ctx = setup();
    const c1 = await ctx.submit.execute({
      title: 'Pipe leak near bus stop',
      description: 'Main drinking water line leaking heavily since morning.',
      category: 'WATER_SUPPLY',
      wardNumber: 3,
      citizenId: 'citizen-1',
    });
    const c2 = await ctx.submit.execute({
      title: 'Streetlight not working',
      description: 'Pole 14 streetlight has been off for three nights.',
      category: 'STREETLIGHTS',
      wardNumber: 5,
      citizenId: 'citizen-2',
    });

    assert.match(c1.complaintNumber, /^CMP-VGP-\d{4}-\d{5}$/);
    assert.notEqual(c1.complaintNumber, c2.complaintNumber);

    const filtered = await ctx.list.execute({ category: 'WATER_SUPPLY', wardNumber: 3 });
    assert.equal(filtered.total, 1);
    assert.equal(filtered.items[0].id, c1.id);
  });

  it('enforces photo attachment limits', async () => {
    const ctx = setup();
    const c = await ctx.submit.execute({
      title: 'Drainage overflow',
      description: 'Drainage water overflowing onto main road.',
      wardNumber: 2,
      citizenId: 'citizen-1',
    });

    for (let i = 0; i < 5; i += 1) {
      await ctx.addAttachment.execute({
        complaintId: c.id,
        fileUrl: `https://example.com/photo-${i}.jpg`,
        fileName: `photo-${i}.jpg`,
        mimeType: 'image/jpeg',
        sizeBytes: 1024,
        uploadedBy: 'citizen-1',
      });
    }

    await assert.rejects(() =>
      ctx.addAttachment.execute({
        complaintId: c.id,
        fileUrl: 'https://example.com/photo-6.jpg',
        fileName: 'photo-6.jpg',
        mimeType: 'image/jpeg',
        sizeBytes: 1024,
        uploadedBy: 'citizen-1',
      }),
    );
  });

  it('runs assign, reassign, priority, comments, escalation, status, history, and feedback', async () => {
    const ctx = setup();
    const c = await ctx.submit.execute({
      title: 'Broken handpump',
      description: 'Handpump near temple stopped pumping water.',
      category: 'WATER_SUPPLY',
      wardNumber: 1,
      citizenId: 'citizen-1',
    });

    const assigned = await ctx.assign.execute({
      complaintId: c.id,
      staffId: 'staff-1',
      assignedBy: 'secretary-1',
    });
    assert.equal(assigned.status, 'ASSIGNED');

    const reassigned = await ctx.reassign.execute({
      complaintId: c.id,
      newStaffId: 'staff-2',
      reassignedBy: 'secretary-1',
      reason: 'Staff on field leave today',
    });
    assert.equal(reassigned.assignedStaffId, 'staff-2');

    const prioritized = await ctx.updatePriority.execute({
      complaintId: c.id,
      priority: 'HIGH',
      updatedBy: 'secretary-1',
    });
    assert.equal(prioritized.priority, 'HIGH');

    await ctx.addComment.execute({
      complaintId: c.id,
      authorId: 'staff-2',
      authorRole: 'STAFF',
      body: 'Ordered spare washer',
      isInternal: true,
    });
    await ctx.addComment.execute({
      complaintId: c.id,
      authorId: 'staff-2',
      authorRole: 'STAFF',
      body: 'Team will visit tomorrow morning',
      isInternal: false,
    });
    assert.equal((await ctx.listComments.execute(c.id, false)).length, 1);
    assert.equal((await ctx.listComments.execute(c.id, true)).length, 2);

    const escalated = await ctx.escalate.execute({
      complaintId: c.id,
      escalatedBy: 'secretary-1',
      reason: 'Exceeded target SLA window',
    });
    assert.equal(escalated.status, 'ESCALATED');
    assert.equal(escalated.escalationLevel, 1);
    assert.equal(escalated.priority, 'CRITICAL');

    const resolved = await ctx.updateStatus.execute({
      complaintId: c.id,
      status: 'RESOLVED',
      updatedBy: 'staff-2',
      note: 'Replaced washer and tested flow',
    });
    assert.equal(resolved.status, 'RESOLVED');
    assert.equal(isComplaintSlaBreached(resolved), false);

    const feedback = await ctx.submitFeedback.execute({
      complaintId: c.id,
      citizenId: 'citizen-1',
      rating: 5,
      comment: 'Quick fix, thank you!',
    });
    assert.equal(feedback.rating, 5);

    const history = await ctx.getHistory.execute(c.id);
    assert.ok(history.length >= 6);
  });
});
