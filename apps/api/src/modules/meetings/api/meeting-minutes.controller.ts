import {
  GetMeetingMinutesUseCase,
  MinutesForbiddenError,
  MinutesNotFoundError,
  MinutesValidationError,
  RecordMeetingMinutesUseCase,
  UpdateMeetingMinutesUseCase,
  type RecordMeetingMinutesInput,
  type UpdateMeetingMinutesInput,
} from '../application/manage-minutes.usecase.ts';

export interface HttpResponse<T = unknown> {
  status: number;
  body: T;
}

export class MeetingMinutesController {
  private readonly recordMinutes: RecordMeetingMinutesUseCase;
  private readonly updateMinutes: UpdateMeetingMinutesUseCase;
  private readonly getMinutes: GetMeetingMinutesUseCase;

  constructor(
    recordMinutes: RecordMeetingMinutesUseCase,
    updateMinutes: UpdateMeetingMinutesUseCase,
    getMinutes: GetMeetingMinutesUseCase,
  ) {
    this.recordMinutes = recordMinutes;
    this.updateMinutes = updateMinutes;
    this.getMinutes = getMinutes;
  }

  /** POST /api/v1/meetings/:id/minutes */
  async record(req: {
    params: { id: string };
    body: Partial<RecordMeetingMinutesInput>;
    authUserId?: string;
    authUserRole?: string;
  }): Promise<HttpResponse> {
    try {
      const minutes = await this.recordMinutes.execute({
        ...req.body,
        meetingId: req.params.id,
        recordedBy: req.authUserId ?? req.body?.recordedBy,
        authorRole: req.authUserRole ?? req.body?.authorRole,
      });
      return {
        status: 201,
        body: { data: minutes, message: 'Meeting minutes recorded successfully.' },
      };
    } catch (err) {
      return this.handleError(err);
    }
  }

  /** PATCH /api/v1/meetings/:id/minutes/:minutesId */
  async update(req: {
    params: { id: string; minutesId: string };
    body: Partial<UpdateMeetingMinutesInput>;
    authUserRole?: string;
  }): Promise<HttpResponse> {
    try {
      const minutes = await this.updateMinutes.execute({
        ...req.body,
        meetingId: req.params.id,
        minutesId: req.params.minutesId,
        authorRole: req.authUserRole ?? req.body?.authorRole,
      });
      return {
        status: 200,
        body: { data: minutes, message: 'Meeting minutes updated successfully.' },
      };
    } catch (err) {
      return this.handleError(err);
    }
  }

  /** GET /api/v1/meetings/:id/minutes */
  async getByMeeting(req: { params: { id: string } }): Promise<HttpResponse> {
    try {
      const minutes = await this.getMinutes.execute(req.params.id);
      return { status: 200, body: { data: minutes } };
    } catch (err) {
      return this.handleError(err);
    }
  }

  private handleError(err: unknown): HttpResponse {
    if (err instanceof MinutesForbiddenError) {
      return { status: 403, body: { error: 'FORBIDDEN', message: err.message } };
    }
    if (err instanceof MinutesNotFoundError) {
      return { status: 404, body: { error: 'NOT_FOUND', message: err.message } };
    }
    if (err instanceof MinutesValidationError) {
      return {
        status: 400,
        body: {
          error: 'VALIDATION_ERROR',
          message: 'Please fix the validation errors.',
          details: err.details,
        },
      };
    }
    return { status: 500, body: { error: 'INTERNAL_SERVER_ERROR' } };
  }
}
