export type AppSettings = {
  globalAutoshipDiscount: number;
  freeShippingThreshold: number;
  shippingFee: number;
  taxRate: number;
  currency: string;
  failedPaymentRetryCount: number;
  autoPaymentDayBehavior: 'SAME_DAY' | 'LAST_DAY_OF_MONTH';
};
