export type PaymentAttemptStatus = 'SUCCESS' | 'FAILED';

export type PaymentType = 'ONE_TIME' | 'AUTOSHIP_INITIAL' | 'AUTOSHIP_RENEWAL';

export type PaymentAttempt = {
  id: string;
  subscriptionId?: string;
  orderId?: string;
  userId: string;
  amount: number;
  status: PaymentAttemptStatus;
  paymentType: PaymentType;
  paymentToken?: string;
  failureReason?: string;
  createdAt: string;
};

export type SavedPaymentMethod = {
  id: string;
  userId: string;
  provider: 'MOCK' | 'IYZICO' | 'STRIPE';
  cardLast4: string;
  cardBrand: string;
  paymentToken: string;
  isDefault: boolean;
  createdAt: string;
};
