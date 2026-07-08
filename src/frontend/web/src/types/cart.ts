export type PurchaseType = 'ONE_TIME' | 'AUTOSHIP';

export type CartItem = {
  id: string;
  productId: string;
  quantity: number;
  purchaseType: PurchaseType;
  autoshipDiscountPercent?: number;
  autoshipInterval?: 'MONTHLY';
  firstPaymentDate?: string;
  nextBillingDate?: string;
};
