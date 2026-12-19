// What the Administration service needs from the Notification service.
export abstract class NotificationsClient {
  // Sends one notification to one member.
  abstract notify(
    userId: string,
    title: string,
    detail: string,
    link: string,
    token: string,
  ): Promise<void>;
}
