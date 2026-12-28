import { NotificationCentreService } from '../application/notification-centre.usecase';

export interface NotificationHttpResponse<T = unknown> {
  status: number;
  body: T;
}

export class NotificationController {
  constructor(private readonly service: NotificationCentreService) {}

  /** GET /api/v1/notifications */
  async list(req: {
    authUserId: string;
    query?: { unreadOnly?: boolean };
  }): Promise<NotificationHttpResponse> {
    const data = await this.service.list(req.authUserId, Boolean(req.query?.unreadOnly));
    return { status: 200, body: { data } };
  }

  /** PATCH /api/v1/notifications/:id/read */
  async markRead(req: {
    params: { id: string };
    authUserId: string;
  }): Promise<NotificationHttpResponse> {
    const updated = await this.service.markRead(req.params.id, req.authUserId);
    if (!updated) {
      return { status: 404, body: { error: 'NOT_FOUND' } };
    }
    return { status: 200, body: { data: updated } };
  }

  /** POST /api/v1/notifications/read-all */
  async markAllRead(req: { authUserId: string }): Promise<NotificationHttpResponse> {
    const result = await this.service.markAllRead(req.authUserId);
    return { status: 200, body: { data: result } };
  }
}
