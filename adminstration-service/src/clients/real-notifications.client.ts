import { BadGatewayException } from '@nestjs/common';
import { NotificationsClient } from './notifications.client';
import { callService } from './service-call';

// The real Notification service. Used when FAKE_NOTIFICATIONS=false.
//
// The Notification service must offer this call to a token with role = admin:
//   POST /notifications  { userId, title, detail, link }
export class RealNotificationsClient extends NotificationsClient {
  constructor(private readonly baseUrl: string) {
    super();
  }

  async notify(
    userId: string,
    title: string,
    detail: string,
    link: string,
    token: string,
  ): Promise<void> {
    const body = { userId: userId, title: title, detail: detail, link: link };
    const result = await callService('Notification', this.baseUrl, '/notifications', token, 'POST', body);

    if (result.status >= 400) {
      throw new BadGatewayException('The Notification service could not send the notification.');
    }
  }
}
