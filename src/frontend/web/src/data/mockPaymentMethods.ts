import type { SavedPaymentMethod } from '../types/payment';

export const mockPaymentMethods: SavedPaymentMethod[] = [
  { id: 'pm-1', userId: 'user-1', provider: 'MOCK', cardLast4: '4532', cardBrand: 'Visa', paymentToken: 'mock_card_user1_visa_4532', isDefault: true, createdAt: '2025-11-15' },
  { id: 'pm-2', userId: 'user-1', provider: 'MOCK', cardLast4: '8901', cardBrand: 'Mastercard', paymentToken: 'mock_card_user1_mc_8901', isDefault: false, createdAt: '2026-01-10' },
  { id: 'pm-3', userId: 'user-2', provider: 'MOCK', cardLast4: '2345', cardBrand: 'Visa', paymentToken: 'mock_card_user2_visa_2345', isDefault: true, createdAt: '2025-12-20' },
  { id: 'pm-4', userId: 'user-2', provider: 'MOCK', cardLast4: '6789', cardBrand: 'Troy', paymentToken: 'mock_card_user2_troy_6789', isDefault: false, createdAt: '2026-02-05' },
  { id: 'pm-5', userId: 'user-3', provider: 'MOCK', cardLast4: '1122', cardBrand: 'Mastercard', paymentToken: 'mock_card_user3_mc_1122', isDefault: true, createdAt: '2026-01-25' },
];
