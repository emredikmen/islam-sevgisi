export const NOTIFICATION_SENDER = Symbol('NOTIFICATION_SENDER');
export interface NotificationMessage { type: string; title: string; body: string }
export interface NotificationSender { sendToDevice(pushToken: string, message: NotificationMessage): Promise<void> }
export class NotificationDeliveryNotConfiguredError extends Error {}
export class DisabledNotificationSender implements NotificationSender {
  sendToDevice(_pushToken: string, _message: NotificationMessage): Promise<void> {
    void _pushToken;
    void _message;
    return Promise.reject(
      new NotificationDeliveryNotConfiguredError(
        'Notification delivery is not configured',
      ),
    );
  }
}
