/**
 * Mock ödeme simülasyonu.
 *
 * Gerçek sistemde bu fonksiyon yerine iyzico / Stripe gibi bir ödeme
 * sağlayıcısının API'si çağrılır. Kart numarası, CVV gibi bilgiler
 * hiçbir zaman düz metin olarak saklanmaz — sadece provider'ın
 * döndürdüğü token (paymentToken / savedPaymentMethodId) saklanır.
 *
 * Türkiye için iyzico kart saklama ve tekrarlı ödeme altyapısı
 * değerlendirilebilir. Stripe'da da customer id / token mantığı
 * kullanılabilir.
 */

/** Tek seferlik ödeme simülasyonu — %95 başarı oranı */
export function simulateOneTimePayment(): { success: boolean; token: string; failureReason?: string } {
  const success = Math.random() > 0.05;
  return {
    success,
    token: success ? `mock_tok_${Date.now()}_${Math.random().toString(36).slice(2, 8)}` : '',
    failureReason: success ? undefined : 'Kart bakiyesi yetersiz (mock)',
  };
}

/**
 * Tekrarlı ödeme simülasyonu — %85 başarı oranı
 * Bu fonksiyon mock cron tarafından her ay çağrılır.
 */
export function simulateRecurringPayment(subscriptionId: string): {
  success: boolean;
  token: string;
  failureReason?: string;
} {
  const success = Math.random() > 0.15;
  return {
    success,
    token: success
      ? `mock_recurring_${subscriptionId}_${Date.now()}`
      : '',
    failureReason: success ? undefined : randomFailureReason(),
  };
}

/** Mock kart token oluşturur */
export function generateMockPaymentToken(): string {
  return `mock_card_${Date.now()}_${Math.random().toString(36).slice(2, 10)}`;
}

/** Rastgele başarısızlık nedeni */
function randomFailureReason(): string {
  const reasons = [
    'Kart bakiyesi yetersiz',
    'Kart limiti aşıldı',
    'Kart numarası geçersiz',
    'Banka tarafından reddedildi',
    '3D Secure doğrulaması başarısız',
    'Kart süresi dolmuş',
  ];
  return reasons[Math.floor(Math.random() * reasons.length)] + ' (mock)';
}
