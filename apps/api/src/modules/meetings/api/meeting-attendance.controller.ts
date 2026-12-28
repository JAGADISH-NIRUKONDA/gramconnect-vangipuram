import {
  AttendanceValidationError,
  GetAttendanceSummaryUseCase,
  SetAttendanceStatusUseCase,
} from '../application/attendance-summary.usecase.ts';
import type { AttendanceStatus } from '../domain/meeting-attendance.entity.ts';

export interface AttendanceHttpResponse<T = unknown> {
  status: number;
  body: T;
}

export class MeetingAttendanceController {
  private readonly getSummaryUseCase: GetAttendanceSummaryUseCase;
  private readonly setStatusUseCase: SetAttendanceStatusUseCase;

  constructor(
    getSummaryUseCase: GetAttendanceSummaryUseCase,
    setStatusUseCase: SetAttendanceStatusUseCase,
  ) {
    this.getSummaryUseCase = getSummaryUseCase;
    this.setStatusUseCase = setStatusUseCase;
  }

  /** GET /api/v1/meetings/:id/attendance/summary */
  async getSummary(req: { params: { id: string } }): Promise<AttendanceHttpResponse> {
    try {
      const summary = await this.getSummaryUseCase.execute(req.params.id);
      return { status: 200, body: { data: summary } };
    } catch {
      return { status: 500, body: { error: 'INTERNAL_SERVER_ERROR' } };
    }
  }

  /** PATCH /api/v1/meetings/:id/attendance/:participantId */
  async updateAttendance(req: {
    params: { id: string; participantId: string };
    body: { status: AttendanceStatus };
  }): Promise<AttendanceHttpResponse> {
    try {
      const summary = await this.setStatusUseCase.execute({
        meetingId: req.params.id,
        participantId: req.params.participantId,
        status: req.body?.status,
      });
      return { status: 200, body: { data: summary } };
    } catch (err) {
      if (err instanceof AttendanceValidationError) {
        return {
          status: 400,
          body: { error: 'VALIDATION_ERROR', message: err.message },
        };
      }
      return { status: 500, body: { error: 'INTERNAL_SERVER_ERROR' } };
    }
  }
}
