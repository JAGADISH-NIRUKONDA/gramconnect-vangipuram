import {
  ServiceValidationError,
  SubmitServiceRequestUseCase,
  type SubmitServiceRequestInput,
} from '../application/submit-service-request.usecase';

export interface ServiceHttpResponse<T = unknown> {
  status: number;
  body: T;
}

export class ServiceRequestController {
  constructor(private readonly submitUseCase: SubmitServiceRequestUseCase) {}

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
