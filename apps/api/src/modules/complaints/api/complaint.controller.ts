import {
  SubmitComplaintFeedbackUseCase,
  type SubmitComplaintFeedbackInput,
} from '../application/submit-complaint-feedback.usecase';
import {
  EscalateComplaintUseCase,
  type EscalateComplaintInput,
} from '../application/escalate-complaint.usecase';
import {
  ReassignComplaintUseCase,
  type ReassignComplaintInput,
} from '../application/reassign-complaint.usecase';
import {
  AddComplaintCommentUseCase,
  ListComplaintCommentsUseCase,
  type AddComplaintCommentInput,
} from '../application/complaint-comments.usecase';
import {
  UpdateComplaintPriorityUseCase,
  type UpdateComplaintPriorityInput,
} from '../application/update-complaint-priority.usecase';
import { GetComplaintHistoryUseCase } from '../application/get-complaint-history.usecase';
import {
  UpdateComplaintStatusUseCase,
  type UpdateComplaintStatusInput,
} from '../application/update-complaint-status.usecase';
import {
  AssignComplaintUseCase,
  type AssignComplaintInput,
} from '../application/assign-complaint.usecase';
import {
  ListComplaintsUseCase,
  type ListComplaintsQuery,
} from '../application/list-complaints.usecase';
import {
  AddComplaintAttachmentUseCase,
  NotFoundError,
  type AddComplaintAttachmentInput,
} from '../application/add-complaint-attachment.usecase';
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
  constructor(
    private readonly submitComplaint: SubmitComplaintUseCase,
    private readonly addComplaintAttachment?: AddComplaintAttachmentUseCase,
    private readonly listComplaints?: ListComplaintsUseCase,
    private readonly assignComplaint?: AssignComplaintUseCase,
    private readonly updateComplaintStatus?: UpdateComplaintStatusUseCase,
    private readonly getComplaintHistory?: GetComplaintHistoryUseCase,
    private readonly updateComplaintPriority?: UpdateComplaintPriorityUseCase,
    private readonly addComplaintComment?: AddComplaintCommentUseCase,
    private readonly listComplaintComments?: ListComplaintCommentsUseCase,
    private readonly reassignComplaint?: ReassignComplaintUseCase,
    private readonly escalateComplaint?: EscalateComplaintUseCase,
    private readonly submitComplaintFeedback?: SubmitComplaintFeedbackUseCase,
  ) {}

  /** GET /api/v1/complaints/categories */
  async listCategories(): Promise<HttpResponse> {
    return { status: 200, body: { data: listComplaintCategories() } };
  }

  /** GET /api/v1/complaints */
  async list(req: { query?: ListComplaintsQuery } = {}): Promise<HttpResponse> {
    if (!this.listComplaints) {
      return { status: 501, body: { error: 'NOT_IMPLEMENTED' } };
    }
    try {
      const result = await this.listComplaints.execute(req.query ?? {});
      return { status: 200, body: { data: result } };
    } catch {
      return { status: 500, body: { error: 'INTERNAL_SERVER_ERROR' } };
    }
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

  /** POST /api/v1/complaints/:id/feedback */
  async submitFeedback(req: {
    params: { id: string };
    body: Partial<SubmitComplaintFeedbackInput>;
    authUserId?: string;
  }): Promise<HttpResponse> {
    if (!this.submitComplaintFeedback) {
      return { status: 501, body: { error: 'NOT_IMPLEMENTED' } };
    }
    try {
      const feedback = await this.submitComplaintFeedback.execute({
        complaintId: req.params.id,
        citizenId: req.authUserId ?? req.body?.citizenId,
        rating: req.body?.rating,
        comment: req.body?.comment,
      });
      return { status: 201, body: { data: feedback } };
    } catch (err) {
      if (err instanceof ValidationError) {
        return {
          status: 400,
          body: { error: 'VALIDATION_ERROR', details: err.details },
        };
      }
      if (err instanceof NotFoundError) {
        return { status: 404, body: { error: 'NOT_FOUND', message: err.message } };
      }
      return { status: 500, body: { error: 'INTERNAL_SERVER_ERROR' } };
    }
  }

  /** POST /api/v1/complaints/:id/escalate */
  async escalate(req: {
    params: { id: string };
    body: Partial<EscalateComplaintInput>;
    authUserId?: string;
  }): Promise<HttpResponse> {
    if (!this.escalateComplaint) {
      return { status: 501, body: { error: 'NOT_IMPLEMENTED' } };
    }
    try {
      const updated = await this.escalateComplaint.execute({
        complaintId: req.params.id,
        reason: req.body?.reason,
        assignToStaffId: req.body?.assignToStaffId,
        escalatedBy: req.authUserId ?? req.body?.escalatedBy,
      });
      return { status: 200, body: { data: updated } };
    } catch (err) {
      if (err instanceof ValidationError) {
        return {
          status: 400,
          body: { error: 'VALIDATION_ERROR', details: err.details },
        };
      }
      if (err instanceof NotFoundError) {
        return { status: 404, body: { error: 'NOT_FOUND', message: err.message } };
      }
      return { status: 500, body: { error: 'INTERNAL_SERVER_ERROR' } };
    }
  }

  /** PATCH /api/v1/complaints/:id/reassign */
  async reassign(req: {
    params: { id: string };
    body: Partial<ReassignComplaintInput>;
    authUserId?: string;
  }): Promise<HttpResponse> {
    if (!this.reassignComplaint) {
      return { status: 501, body: { error: 'NOT_IMPLEMENTED' } };
    }
    try {
      const updated = await this.reassignComplaint.execute({
        complaintId: req.params.id,
        newStaffId: req.body?.newStaffId,
        reason: req.body?.reason,
        reassignedBy: req.authUserId ?? req.body?.reassignedBy,
      });
      return { status: 200, body: { data: updated } };
    } catch (err) {
      if (err instanceof ValidationError) {
        return {
          status: 400,
          body: { error: 'VALIDATION_ERROR', details: err.details },
        };
      }
      if (err instanceof NotFoundError) {
        return { status: 404, body: { error: 'NOT_FOUND', message: err.message } };
      }
      return { status: 500, body: { error: 'INTERNAL_SERVER_ERROR' } };
    }
  }

  /** POST /api/v1/complaints/:id/comments */
  async addComment(req: {
    params: { id: string };
    body: Partial<AddComplaintCommentInput>;
    authUserId?: string;
    authUserRole?: AddComplaintCommentInput['authorRole'];
  }): Promise<HttpResponse> {
    if (!this.addComplaintComment) {
      return { status: 501, body: { error: 'NOT_IMPLEMENTED' } };
    }
    try {
      const comment = await this.addComplaintComment.execute({
        ...req.body,
        complaintId: req.params.id,
        authorId: req.authUserId ?? req.body?.authorId,
        authorRole: req.authUserRole ?? req.body?.authorRole,
      });
      return { status: 201, body: { data: comment } };
    } catch (err) {
      if (err instanceof ValidationError) {
        return {
          status: 400,
          body: { error: 'VALIDATION_ERROR', details: err.details },
        };
      }
      if (err instanceof NotFoundError) {
        return { status: 404, body: { error: 'NOT_FOUND', message: err.message } };
      }
      return { status: 500, body: { error: 'INTERNAL_SERVER_ERROR' } };
    }
  }

  /** GET /api/v1/complaints/:id/comments */
  async listComments(req: {
    params: { id: string };
    includeInternal?: boolean;
  }): Promise<HttpResponse> {
    if (!this.listComplaintComments) {
      return { status: 501, body: { error: 'NOT_IMPLEMENTED' } };
    }
    try {
      const comments = await this.listComplaintComments.execute(
        req.params.id,
        Boolean(req.includeInternal),
      );
      return { status: 200, body: { data: comments } };
    } catch (err) {
      if (err instanceof NotFoundError) {
        return { status: 404, body: { error: 'NOT_FOUND', message: err.message } };
      }
      return { status: 500, body: { error: 'INTERNAL_SERVER_ERROR' } };
    }
  }

  /** PATCH /api/v1/complaints/:id/priority */
  async updatePriority(req: {
    params: { id: string };
    body: Partial<UpdateComplaintPriorityInput>;
    authUserId?: string;
  }): Promise<HttpResponse> {
    if (!this.updateComplaintPriority) {
      return { status: 501, body: { error: 'NOT_IMPLEMENTED' } };
    }
    try {
      const updated = await this.updateComplaintPriority.execute({
        complaintId: req.params.id,
        priority: req.body?.priority,
        reason: req.body?.reason,
        updatedBy: req.authUserId ?? req.body?.updatedBy,
      });
      return { status: 200, body: { data: updated } };
    } catch (err) {
      if (err instanceof ValidationError) {
        return {
          status: 400,
          body: { error: 'VALIDATION_ERROR', details: err.details },
        };
      }
      if (err instanceof NotFoundError) {
        return { status: 404, body: { error: 'NOT_FOUND', message: err.message } };
      }
      return { status: 500, body: { error: 'INTERNAL_SERVER_ERROR' } };
    }
  }

  /** GET /api/v1/complaints/:id/history */
  async getHistory(req: { params: { id: string } }): Promise<HttpResponse> {
    if (!this.getComplaintHistory) {
      return { status: 501, body: { error: 'NOT_IMPLEMENTED' } };
    }
    try {
      const entries = await this.getComplaintHistory.execute(req.params.id);
      return { status: 200, body: { data: entries } };
    } catch (err) {
      if (err instanceof NotFoundError) {
        return { status: 404, body: { error: 'NOT_FOUND', message: err.message } };
      }
      return { status: 500, body: { error: 'INTERNAL_SERVER_ERROR' } };
    }
  }

  /** PATCH /api/v1/complaints/:id/status */
  async updateStatus(req: {
    params: { id: string };
    body: Partial<UpdateComplaintStatusInput>;
    authUserId?: string;
  }): Promise<HttpResponse> {
    if (!this.updateComplaintStatus) {
      return { status: 501, body: { error: 'NOT_IMPLEMENTED' } };
    }
    try {
      const updated = await this.updateComplaintStatus.execute({
        complaintId: req.params.id,
        status: req.body?.status,
        note: req.body?.note,
        updatedBy: req.authUserId ?? req.body?.updatedBy,
      });
      return { status: 200, body: { data: updated } };
    } catch (err) {
      if (err instanceof ValidationError) {
        return {
          status: 400,
          body: { error: 'VALIDATION_ERROR', details: err.details },
        };
      }
      if (err instanceof NotFoundError) {
        return { status: 404, body: { error: 'NOT_FOUND', message: err.message } };
      }
      return { status: 500, body: { error: 'INTERNAL_SERVER_ERROR' } };
    }
  }

  /** PATCH /api/v1/complaints/:id/assign */
  async assign(req: {
    params: { id: string };
    body: Partial<AssignComplaintInput>;
    authUserId?: string;
  }): Promise<HttpResponse> {
    if (!this.assignComplaint) {
      return { status: 501, body: { error: 'NOT_IMPLEMENTED' } };
    }
    try {
      const updated = await this.assignComplaint.execute({
        complaintId: req.params.id,
        staffId: req.body?.staffId,
        assignedBy: req.authUserId ?? req.body?.assignedBy,
      });
      return { status: 200, body: { data: updated } };
    } catch (err) {
      if (err instanceof ValidationError) {
        return {
          status: 400,
          body: { error: 'VALIDATION_ERROR', details: err.details },
        };
      }
      if (err instanceof NotFoundError) {
        return { status: 404, body: { error: 'NOT_FOUND', message: err.message } };
      }
      return { status: 500, body: { error: 'INTERNAL_SERVER_ERROR' } };
    }
  }

  /** POST /api/v1/complaints/:id/attachments */
  async addAttachment(req: {
    params: { id: string };
    body: Partial<AddComplaintAttachmentInput>;
    authUserId?: string;
  }): Promise<HttpResponse> {
    if (!this.addComplaintAttachment) {
      return { status: 501, body: { error: 'NOT_IMPLEMENTED' } };
    }
    try {
      const attachment = await this.addComplaintAttachment.execute({
        ...req.body,
        complaintId: req.params.id,
        uploadedBy: req.authUserId ?? req.body?.uploadedBy,
      });
      return { status: 201, body: { data: attachment } };
    } catch (err) {
      if (err instanceof ValidationError) {
        return {
          status: 400,
          body: { error: 'VALIDATION_ERROR', details: err.details },
        };
      }
      if (err instanceof NotFoundError) {
        return { status: 404, body: { error: 'NOT_FOUND', message: err.message } };
      }
      return { status: 500, body: { error: 'INTERNAL_SERVER_ERROR' } };
    }
  }
}
