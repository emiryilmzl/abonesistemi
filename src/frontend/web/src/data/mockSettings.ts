import type { AppSettings } from '../types/settings';

export const mockSettings: AppSettings = {
  globalAutoshipDiscount: 10,
  freeShippingThreshold: 500,
  shippingFee: 29.90,
  taxRate: 0.20,
  currency: 'TRY',
  failedPaymentRetryCount: 3,
  autoPaymentDayBehavior: 'SAME_DAY',
};
