import { listComplaintCategories } from '../domain/complaint-category';
import {
  SubmitComplaintUseCase,
  ValidationError,
  type SubmitComplaintInput,
} from '../application/submit-complaint.usecase';

export interface HttpResponse<T = unknown> {
  status: number;
  body: T;
}

export interface SubmitComplaintRequest {
  body: Partial<SubmitComplaintInput>;
  authUserId?: string;
}

export class ComplaintController {
  constructor(private readonly submitComplaint: SubmitComplaintUseCase) {}

  /** GET /api/v1/complaints/categories */
  async listCategories(): Promise<HttpResponse> {
    return { status: 200, body: { data: listComplaintCategories() } };
  }

  /** POST /api/v1/complaints */
  async submit(req: SubmitComplaintRequest): Promise<HttpResponse> {
    try {
      const payload: Partial<SubmitComplaintInput> = {
        ...req.body,
        citizenId: req.authUserId ?? req.body?.citizenId,
      };
      const complaint = await this.submitComplaint.execute(payload);
      return { status: 201, body: { data: complaint } };
    } catch (err) {
      if (err instanceof ValidationError) {
        return {
          status: 400,
          body: { error: 'VALIDATION_ERROR', details: err.details },
        };
      }
      return { status: 500, body: { error: 'INTERNAL_SERVER_ERROR' } };
    }
  }
}
