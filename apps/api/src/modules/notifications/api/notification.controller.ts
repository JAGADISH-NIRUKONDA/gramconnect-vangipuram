import { PushNotificationService } from '../application/push-notification.service';
import type { PushPlatform } from '../domain/push-token.entity';
import { NotificationCentreService } from '../application/notification-centre.usecase';

export interface NotificationHttpResponse<T = unknown> {
  status: number;
  body: T;
}

export class NotificationController {
  constructor(
    private readonly service: NotificationCentreService,
    private readonly pushService?: PushNotificationService,
  ) {}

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

  /** POST /api/v1/notifications/devices */
  async registerDevice(req: {
    authUserId: string;
    body: { token: string; platform: PushPlatform };
  }): Promise<NotificationHttpResponse> {
    if (!this.pushService) {
      return { status: 501, body: { error: 'NOT_IMPLEMENTED' } };
    }
    try {
      const device = await this.pushService.registerDevice({
        userId: req.authUserId,
        token: req.body?.token,
        platform: req.body?.platform,
      });
      return { status: 201, body: { data: device } };
    } catch (err) {
      return {
        status: 400,
        body: { error: 'VALIDATION_ERROR', message: (err as Error).message },
      };
    }
  }

  /** DELETE /api/v1/notifications/devices */
  async unregisterDevice(req: {
    authUserId: string;
    body: { token: string };
  }): Promise<NotificationHttpResponse> {
    if (!this.pushService) {
      return { status: 501, body: { error: 'NOT_IMPLEMENTED' } };
    }
    const removed = await this.pushService.unregisterDevice(
      req.authUserId,
      req.body?.token ?? '',
    );
    return { status: 200, body: { data: { deactivated: removed } } };
  }
}
