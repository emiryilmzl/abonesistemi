export type NotificationType =
  | 'PAYMENT_SUCCESS'
  | 'PAYMENT_FAILED'
  | 'SHIPMENT_CREATED'
  | 'AUTOSHIP_CANCELLED'
  | 'AUTOSHIP_PAUSED'
  | 'AUTOSHIP_REMINDER';

export type Notification = {
  id: string;
  userId: string;
  title: string;
  message: string;
  type: NotificationType;
  isRead: boolean;
  createdAt: string;
};
