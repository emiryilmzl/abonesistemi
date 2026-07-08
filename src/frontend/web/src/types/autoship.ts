export type AutoshipStatus =
  | 'ACTIVE'
  | 'PAUSED'
  | 'CANCELLED'
  | 'PAYMENT_FAILED'
  | 'PAYMENT_PENDING';

export type AutoshipSubscription = {
  id: string;
  userId: string;
  productId: string;
  quantity: number;
  interval: 'MONTHLY';
  discountPercent: number;
  originalPrice: number;
  discountedPrice: number;
  status: AutoshipStatus;
  firstPaymentDate: string;
  lastBillingDate?: string;
  nextBillingDate: string;
  nextShipmentDate: string;
  shippingAddressId: string;
  savedPaymentMethodId: string;
  createdAt: string;
  cancelledAt?: string;
  pausedAt?: string;
};
