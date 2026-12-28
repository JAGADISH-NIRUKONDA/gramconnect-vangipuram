import {
  ArchiveNoticeUseCase,
  PublishNoticeUseCase,
} from '../application/publish-notice.usecase';
import {
  CreateNoticeUseCase,
  NoticeNotFoundError,
  NoticeValidationError,
  type CreateNoticeInput,
} from '../application/create-notice.usecase';

export interface NoticeHttpResponse<T = unknown> {
  status: number;
  body: T;
}

export class NoticeController {
  constructor(
    private readonly createNotice: CreateNoticeUseCase,
    private readonly publishNotice?: PublishNoticeUseCase,
    private readonly archiveNotice?: ArchiveNoticeUseCase,
  ) {}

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

  /** POST /api/v1/notices/:id/publish */
  async publish(req: { params: { id: string } }): Promise<NoticeHttpResponse> {
    if (!this.publishNotice) {
      return { status: 501, body: { error: 'NOT_IMPLEMENTED' } };
    }
    try {
      const updated = await this.publishNotice.execute(req.params.id);
      return { status: 200, body: { data: updated } };
    } catch (err) {
      if (err instanceof NoticeValidationError) {
        return {
          status: 400,
          body: { error: 'VALIDATION_ERROR', details: err.details },
        };
      }
      if (err instanceof NoticeNotFoundError) {
        return { status: 404, body: { error: 'NOT_FOUND', message: err.message } };
      }
      return { status: 500, body: { error: 'INTERNAL_SERVER_ERROR' } };
    }
  }

  /** POST /api/v1/notices/:id/archive */
  async archive(req: { params: { id: string } }): Promise<NoticeHttpResponse> {
    if (!this.archiveNotice) {
      return { status: 501, body: { error: 'NOT_IMPLEMENTED' } };
    }
    try {
      const updated = await this.archiveNotice.execute(req.params.id);
      return { status: 200, body: { data: updated } };
    } catch (err) {
      if (err instanceof NoticeNotFoundError) {
        return { status: 404, body: { error: 'NOT_FOUND', message: err.message } };
      }
      return { status: 500, body: { error: 'INTERNAL_SERVER_ERROR' } };
    }
  }
}
