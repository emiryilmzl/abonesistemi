import type { PaymentAttempt } from '../types/payment';

export const mockPaymentAttempts: PaymentAttempt[] = [
  // Başarılı ödemeler
  { id: 'pa-1', subscriptionId: 'as-1', orderId: 'ord-4', userId: 'user-1', amount: 134.91, status: 'SUCCESS', paymentType: 'AUTOSHIP_INITIAL', paymentToken: 'mock_card_user1_visa_4532', createdAt: '2026-05-07T09:00:00' },
  { id: 'pa-2', subscriptionId: 'as-2', orderId: 'ord-5', userId: 'user-1', amount: 314.91, status: 'SUCCESS', paymentType: 'AUTOSHIP_INITIAL', paymentToken: 'mock_card_user1_visa_4532', createdAt: '2026-05-07T09:01:00' },
  { id: 'pa-3', subscriptionId: 'as-1', orderId: 'ord-6', userId: 'user-1', amount: 134.91, status: 'SUCCESS', paymentType: 'AUTOSHIP_RENEWAL', paymentToken: 'mock_card_user1_visa_4532', createdAt: '2026-06-07T09:00:00' },
  { id: 'pa-4', userId: 'user-1', orderId: 'ord-1', amount: 99.80, status: 'SUCCESS', paymentType: 'ONE_TIME', paymentToken: 'mock_onetime_user1_1', createdAt: '2026-05-10T14:20:00' },
  { id: 'pa-5', userId: 'user-2', orderId: 'ord-2', amount: 799.90, status: 'SUCCESS', paymentType: 'ONE_TIME', paymentToken: 'mock_onetime_user2_1', createdAt: '2026-05-20T11:30:00' },
  { id: 'pa-6', subscriptionId: 'as-4', userId: 'user-2', amount: 73.51, status: 'SUCCESS', paymentType: 'AUTOSHIP_INITIAL', paymentToken: 'mock_card_user2_visa_2345', createdAt: '2026-05-20T09:00:00' },
  { id: 'pa-7', subscriptionId: 'as-10', orderId: 'ord-7', userId: 'user-2', amount: 215.82, status: 'SUCCESS', paymentType: 'AUTOSHIP_INITIAL', paymentToken: 'mock_card_user2_troy_6789', createdAt: '2026-04-15T09:00:00' },
  { id: 'pa-8', userId: 'user-3', orderId: 'ord-3', amount: 1299.90, status: 'SUCCESS', paymentType: 'ONE_TIME', paymentToken: 'mock_onetime_user3_1', createdAt: '2026-06-01T16:45:00' },
  { id: 'pa-9', subscriptionId: 'as-5', userId: 'user-3', amount: 179.55, status: 'SUCCESS', paymentType: 'AUTOSHIP_RENEWAL', paymentToken: 'mock_card_user3_mc_1122', createdAt: '2026-06-10T09:00:00' },

  // Başarısız ödemeler
  { id: 'pa-10', subscriptionId: 'as-10', userId: 'user-2', amount: 215.82, status: 'FAILED', paymentType: 'AUTOSHIP_RENEWAL', paymentToken: 'mock_card_user2_troy_6789', failureReason: 'Kart bakiyesi yetersiz (mock)', createdAt: '2026-06-15T09:00:00' },
  { id: 'pa-11', subscriptionId: 'as-11', userId: 'user-3', amount: 178.24, status: 'FAILED', paymentType: 'AUTOSHIP_RENEWAL', paymentToken: 'mock_card_user3_mc_1122', failureReason: 'Banka tarafından reddedildi (mock)', createdAt: '2026-06-20T09:00:00' },
  { id: 'pa-12', subscriptionId: 'as-10', userId: 'user-2', amount: 215.82, status: 'FAILED', paymentType: 'AUTOSHIP_RENEWAL', paymentToken: 'mock_card_user2_troy_6789', failureReason: 'Kart limiti aşıldı (mock)', createdAt: '2026-06-18T09:00:00' },
];
