import {
  CancelServiceRequestUseCase,
  type CancelServiceRequestInput,
} from '../application/cancel-service-request.usecase';
import { GetServiceHistoryUseCase } from '../application/get-service-history.usecase';
import { TrackServiceRequestUseCase } from '../application/track-service-request.usecase';
import {
  RequestAdditionalInfoUseCase,
  SubmitAdditionalInfoUseCase,
  type RequestAdditionalInfoInput,
  type SubmitAdditionalInfoInput,
} from '../application/additional-info.usecase';
import {
  ReviewServiceRequestUseCase,
  type ReviewServiceRequestInput,
} from '../application/review-service-request.usecase';
import {
  ListServiceRequestsUseCase,
  type ListServiceRequestsQuery,
} from '../application/list-service-requests.usecase';
import { listServiceCategories } from '../domain/service-category';
import {
  ServiceNotFoundError,
  ServiceValidationError,
  SubmitServiceRequestUseCase,
  type SubmitServiceRequestInput,
} from '../application/submit-service-request.usecase';

export interface ServiceHttpResponse<T = unknown> {
  status: number;
  body: T;
}

export class ServiceRequestController {
  constructor(
    private readonly submitUseCase: SubmitServiceRequestUseCase,
    private readonly listUseCase?: ListServiceRequestsUseCase,
    private readonly reviewUseCase?: ReviewServiceRequestUseCase,
    private readonly requestInfoUseCase?: RequestAdditionalInfoUseCase,
    private readonly submitInfoUseCase?: SubmitAdditionalInfoUseCase,
    private readonly trackUseCase?: TrackServiceRequestUseCase,
    private readonly getHistoryUseCase?: GetServiceHistoryUseCase,
    private readonly cancelUseCase?: CancelServiceRequestUseCase,
  ) {}

  /** GET /api/v1/services/categories */
  async listCategories(): Promise<ServiceHttpResponse> {
    return { status: 200, body: { data: listServiceCategories() } };
  }

  /** POST /api/v1/services/:id/cancel */
  async cancel(req: {
    params: { id: string };
    body?: Partial<CancelServiceRequestInput>;
    authUserId?: string;
    isAdmin?: boolean;
  }): Promise<ServiceHttpResponse> {
    if (!this.cancelUseCase) {
      return { status: 501, body: { error: 'NOT_IMPLEMENTED' } };
    }
    try {
      const updated = await this.cancelUseCase.execute({
        requestId: req.params.id,
        actorId: req.authUserId ?? req.body?.actorId,
        reason: req.body?.reason,
        isAdmin: req.isAdmin,
      });
      return { status: 200, body: { data: updated } };
    } catch (err) {
      if (err instanceof ServiceValidationError) {
        return {
          status: 400,
          body: { error: 'VALIDATION_ERROR', details: err.details },
        };
      }
      if (err instanceof ServiceNotFoundError) {
        return { status: 404, body: { error: 'NOT_FOUND', message: err.message } };
      }
      return { status: 500, body: { error: 'INTERNAL_SERVER_ERROR' } };
    }
  }

  /** GET /api/v1/services/:id/history */
  async getHistory(req: { params: { id: string } }): Promise<ServiceHttpResponse> {
    if (!this.getHistoryUseCase) {
      return { status: 501, body: { error: 'NOT_IMPLEMENTED' } };
    }
    try {
      const entries = await this.getHistoryUseCase.execute(req.params.id);
      return { status: 200, body: { data: entries } };
    } catch (err) {
      if (err instanceof ServiceNotFoundError) {
        return { status: 404, body: { error: 'NOT_FOUND', message: err.message } };
      }
      return { status: 500, body: { error: 'INTERNAL_SERVER_ERROR' } };
    }
  }

  /** GET /api/v1/services/track/:requestNumber */
  async track(req: {
    params: { requestNumber: string };
  }): Promise<ServiceHttpResponse> {
    if (!this.trackUseCase) {
      return { status: 501, body: { error: 'NOT_IMPLEMENTED' } };
    }
    try {
      const summary = await this.trackUseCase.execute(req.params.requestNumber);
      return { status: 200, body: { data: summary } };
    } catch (err) {
      if (err instanceof ServiceNotFoundError) {
        return { status: 404, body: { error: 'NOT_FOUND', message: err.message } };
      }
      return { status: 500, body: { error: 'INTERNAL_SERVER_ERROR' } };
    }
  }

  /** POST /api/v1/services/:id/request-info */
  async requestInfo(req: {
    params: { id: string };
    body: Partial<RequestAdditionalInfoInput>;
    authUserId?: string;
  }): Promise<ServiceHttpResponse> {
    if (!this.requestInfoUseCase) {
      return { status: 501, body: { error: 'NOT_IMPLEMENTED' } };
    }
    try {
      const created = await this.requestInfoUseCase.execute({
        serviceRequestId: req.params.id,
        requestedBy: req.authUserId ?? req.body?.requestedBy,
        message: req.body?.message,
      });
      return { status: 201, body: { data: created } };
    } catch (err) {
      if (err instanceof ServiceValidationError) {
        return {
          status: 400,
          body: { error: 'VALIDATION_ERROR', details: err.details },
        };
      }
      if (err instanceof ServiceNotFoundError) {
        return { status: 404, body: { error: 'NOT_FOUND', message: err.message } };
      }
      return { status: 500, body: { error: 'INTERNAL_SERVER_ERROR' } };
    }
  }

  /** POST /api/v1/services/info-requests/:infoId/respond */
  async submitInfo(req: {
    params: { infoId: string };
    body: Partial<SubmitAdditionalInfoInput>;
    authUserId?: string;
  }): Promise<ServiceHttpResponse> {
    if (!this.submitInfoUseCase) {
      return { status: 501, body: { error: 'NOT_IMPLEMENTED' } };
    }
    try {
      const updated = await this.submitInfoUseCase.execute({
        ...req.body,
        infoRequestId: req.params.infoId,
        citizenId: req.authUserId ?? req.body?.citizenId,
      });
      return { status: 200, body: { data: updated } };
    } catch (err) {
      if (err instanceof ServiceValidationError) {
        return {
          status: 400,
          body: { error: 'VALIDATION_ERROR', details: err.details },
        };
      }
      if (err instanceof ServiceNotFoundError) {
        return { status: 404, body: { error: 'NOT_FOUND', message: err.message } };
      }
      return { status: 500, body: { error: 'INTERNAL_SERVER_ERROR' } };
    }
  }

  /** POST /api/v1/services/:id/review */
  async review(req: {
    params: { id: string };
    body: Partial<ReviewServiceRequestInput>;
    authUserId?: string;
  }): Promise<ServiceHttpResponse> {
    if (!this.reviewUseCase) {
      return { status: 501, body: { error: 'NOT_IMPLEMENTED' } };
    }
    try {
      const updated = await this.reviewUseCase.execute({
        ...req.body,
        requestId: req.params.id,
        reviewerId: req.authUserId ?? req.body?.reviewerId,
      });
      return { status: 200, body: { data: updated } };
    } catch (err) {
      if (err instanceof ServiceValidationError) {
        return {
          status: 400,
          body: { error: 'VALIDATION_ERROR', details: err.details },
        };
      }
      if (err instanceof ServiceNotFoundError) {
        return { status: 404, body: { error: 'NOT_FOUND', message: err.message } };
      }
      return { status: 500, body: { error: 'INTERNAL_SERVER_ERROR' } };
    }
  }

  /** GET /api/v1/services */
  async list(req: { query?: ListServiceRequestsQuery } = {}): Promise<ServiceHttpResponse> {
    if (!this.listUseCase) {
      return { status: 501, body: { error: 'NOT_IMPLEMENTED' } };
    }
    try {
      const result = await this.listUseCase.execute(req.query ?? {});
      return { status: 200, body: { data: result } };
    } catch {
      return { status: 500, body: { error: 'INTERNAL_SERVER_ERROR' } };
    }
  }

  /** POST /api/v1/services */
  async submit(req: {
    body: Partial<SubmitServiceRequestInput>;
    authUserId?: string;
  }): Promise<ServiceHttpResponse> {
    try {
      const created = await this.submitUseCase.execute({
        ...req.body,
        citizenId: req.authUserId ?? req.body?.citizenId,
      });
      return { status: 201, body: { data: created } };
    } catch (err) {
      if (err instanceof ServiceValidationError) {
        return {
          status: 400,
          body: { error: 'VALIDATION_ERROR', details: err.details },
        };
      }
      return { status: 500, body: { error: 'INTERNAL_SERVER_ERROR' } };
    }
  }
}
