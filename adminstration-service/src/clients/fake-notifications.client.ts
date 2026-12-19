import { Injectable } from '@nestjs/common';
import { NotificationsClient } from './notifications.client';

export type SentNotification = {
  userId: string;
  title: string;
  detail: string;
  link: string;
};

// Fake Notification service. It only remembers what was sent. Used while FAKE_NOTIFICATIONS=true.
@Injectable()
export class FakeNotificationsClient extends NotificationsClient {
  sent: SentNotification[] = [];

  async notify(
    userId: string,
    title: string,
    detail: string,
    link: string,
    token: string,
  ): Promise<void> {
    this.sent.push({ userId: userId, title: title, detail: detail, link: link });
  }
}
