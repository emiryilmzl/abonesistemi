/**
 * Bir sonraki aylık ödeme tarihini hesaplar.
 * Eğer sonraki ayda aynı gün yoksa ayın son günü kullanılır.
 * Örn: 31 Ocak → 28/29 Şubat
 */
export function getNextMonthlyDate(from: Date | string): Date {
  const date = typeof from === 'string' ? new Date(from) : new Date(from);
  const day = date.getDate();

  // Bir sonraki ay
  const next = new Date(date.getFullYear(), date.getMonth() + 1, 1);
  // Sonraki ayın son günü
  const lastDayOfNextMonth = new Date(next.getFullYear(), next.getMonth() + 1, 0).getDate();
  // Aynı gün mü yoksa ayın son günü mü?
  next.setDate(Math.min(day, lastDayOfNextMonth));

  return next;
}

/** Tarihi TR formatında gösterir */
export function formatDate(date: Date | string): string {
  const d = typeof date === 'string' ? new Date(date) : date;
  return d.toLocaleDateString('tr-TR', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  });
}

/** Tarihi kısa formatta gösterir */
export function formatDateShort(date: Date | string): string {
  const d = typeof date === 'string' ? new Date(date) : date;
  return d.toLocaleDateString('tr-TR', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
  });
}

/** Bugünün ISO tarih string'ini döndürür */
export function todayISO(): string {
  return new Date().toISOString().slice(0, 10);
}

/** Belirli bir tarihten itibaren n gün sonrasını döndürür */
export function addDays(date: Date | string, days: number): Date {
  const d = typeof date === 'string' ? new Date(date) : new Date(date);
  d.setDate(d.getDate() + days);
  return d;
}

/** Bugünün tarihini ISO string olarak döndürür (nextBillingDate karşılaştırması için) */
export function isTodayOrBefore(dateStr: string): boolean {
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const target = new Date(dateStr);
  target.setHours(0, 0, 0, 0);
  return target <= today;
}
