import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  CancelServiceRequestUseCase,
  GetServiceHistoryUseCase,
  InMemoryAdditionalInfoRepository,
  InMemoryServiceRequestRepository,
  InMemoryServiceStatusHistoryRepository,
  ListServiceRequestsUseCase,
  RequestAdditionalInfoUseCase,
  ReviewServiceRequestUseCase,
  SubmitAdditionalInfoUseCase,
  SubmitServiceRequestUseCase,
  TrackServiceRequestUseCase,
} from '../index';

describe('Services module (PR095-PR103)', () => {
  function setup() {
    const serviceRepo = new InMemoryServiceRequestRepository();
    const infoRepo = new InMemoryAdditionalInfoRepository();
    const historyRepo = new InMemoryServiceStatusHistoryRepository();

    return {
      submit: new SubmitServiceRequestUseCase(serviceRepo),
      list: new ListServiceRequestsUseCase(serviceRepo),
      review: new ReviewServiceRequestUseCase(serviceRepo, historyRepo),
      requestInfo: new RequestAdditionalInfoUseCase(serviceRepo, infoRepo),
      submitInfo: new SubmitAdditionalInfoUseCase(serviceRepo, infoRepo),
      track: new TrackServiceRequestUseCase(serviceRepo, infoRepo),
      getHistory: new GetServiceHistoryUseCase(serviceRepo, historyRepo),
      cancel: new CancelServiceRequestUseCase(serviceRepo, historyRepo),
    };
  }

  it('handles submit, info request loop, review approval, tracking, and history', async () => {
    const ctx = setup();
    const req = await ctx.submit.execute({
      citizenId: 'citizen-1',
      category: 'WATER_CONNECTION',
      title: 'New domestic water tap',
      description: 'Requesting new tap connection for House No 4-12.',
      wardNumber: 4,
    });
    assert.match(req.requestNumber, /^SRV-VGP-\d{4}-\d{5}$/);

    const infoReq = await ctx.requestInfo.execute({
      serviceRequestId: req.id,
      requestedBy: 'staff-1',
      message: 'Please share latest house tax receipt URL.',
    });

    const trackingDuringInfo = await ctx.track.execute(req.requestNumber);
    assert.equal(trackingDuringInfo.status, 'INFO_REQUESTED');
    assert.equal(trackingDuringInfo.pendingInfoRequests.length, 1);

    await ctx.submitInfo.execute({
      infoRequestId: infoReq.id,
      citizenId: 'citizen-1',
      response: 'Uploaded tax receipt.',
      attachmentUrls: ['https://example.com/tax-receipt.pdf'],
    });

    const approved = await ctx.review.execute({
      requestId: req.id,
      reviewerId: 'staff-1',
      decision: 'APPROVE',
      note: 'Verified receipt',
    });
    assert.equal(approved.status, 'APPROVED');

    const completed = await ctx.review.execute({
      requestId: req.id,
      reviewerId: 'staff-1',
      decision: 'COMPLETE',
    });
    assert.equal(completed.status, 'COMPLETED');

    const history = await ctx.getHistory.execute(req.id);
    assert.equal(history.length, 2);
  });

  it('allows owner to cancel pending request and blocks non-owner', async () => {
    const ctx = setup();
    const req = await ctx.submit.execute({
      citizenId: 'citizen-owner',
      category: 'SANITATION_SERVICE',
      title: 'Extra waste pickup',
      description: 'Need extra pickup after family function.',
      wardNumber: 2,
    });

    await assert.rejects(() =>
      ctx.cancel.execute({ requestId: req.id, actorId: 'other-user' }),
    );

    const cancelled = await ctx.cancel.execute({
      requestId: req.id,
      actorId: 'citizen-owner',
      reason: 'No longer needed',
    });
    assert.equal(cancelled.status, 'CANCELLED');

    const list = await ctx.list.execute({ status: 'CANCELLED' });
    assert.equal(list.total, 1);
  });
});
