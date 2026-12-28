import {
  CreateNoticeUseCase,
  NoticeValidationError,
  type CreateNoticeInput,
} from '../application/create-notice.usecase';

export interface NoticeHttpResponse<T = unknown> {
  status: number;
  body: T;
}

export class NoticeController {
  constructor(private readonly createNotice: CreateNoticeUseCase) {}

  /** POST /api/v1/notices */
  async create(req: {
    body: Partial<CreateNoticeInput>;
    authUserId?: string;
  }): Promise<NoticeHttpResponse> {
    try {
      const created = await this.createNotice.execute({
        ...req.body,
        createdBy: req.authUserId ?? req.body?.createdBy,
      });
      return { status: 201, body: { data: created } };
    } catch (err) {
      if (err instanceof NoticeValidationError) {
        return {
          status: 400,
          body: { error: 'VALIDATION_ERROR', details: err.details },
        };
      }
      return { status: 500, body: { error: 'INTERNAL_SERVER_ERROR' } };
    }
  }
}
