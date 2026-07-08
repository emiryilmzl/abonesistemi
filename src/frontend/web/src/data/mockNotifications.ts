import type { Notification } from '../types/notification';

export const mockNotifications: Notification[] = [
  { id: 'notif-1', userId: 'user-1', title: 'Ödeme başarılı', message: 'Temel İhtiyaç Ürünü A1 için aylık ödemeniz başarıyla alındı. Siparişiniz hazırlanıyor.', type: 'PAYMENT_SUCCESS', isRead: false, createdAt: '2026-07-01T09:00:00' },
  { id: 'notif-2', userId: 'user-1', title: 'Kargoya verildi', message: 'Sipariş #ORD-004 kargoya verildi. Takip numaranız: TR123456789.', type: 'SHIPMENT_CREATED', isRead: true, createdAt: '2026-06-28T14:30:00' },
  { id: 'notif-3', userId: 'user-1', title: 'Sonraki gönderim hatırlatması', message: 'Premium Bakım Ürünü B1 otomatik gönderiminiz 3 gün içinde yenilenecek.', type: 'AUTOSHIP_REMINDER', isRead: false, createdAt: '2026-07-04T10:00:00' },
  { id: 'notif-4', userId: 'user-2', title: 'Ödeme başarısız', message: 'Ev Bakım Ürünü C1 için aylık ödeme alınamadı. Lütfen kart bilgilerinizi güncelleyin.', type: 'PAYMENT_FAILED', isRead: false, createdAt: '2026-07-02T08:00:00' },
  { id: 'notif-5', userId: 'user-2', title: 'Otomatik gönderim duraklatıldı', message: 'Günlük Destek Ürünü D1 otomatik gönderiminiz duraklatıldı. İstediğiniz zaman tekrar aktif edebilirsiniz.', type: 'AUTOSHIP_PAUSED', isRead: true, createdAt: '2026-06-25T16:00:00' },
  { id: 'notif-6', userId: 'user-2', title: 'Ödeme başarılı', message: 'Çok Amaçlı Ürün C2 için ödemeniz başarıyla alındı.', type: 'PAYMENT_SUCCESS', isRead: true, createdAt: '2026-06-15T09:30:00' },
  { id: 'notif-7', userId: 'user-3', title: 'Otomatik gönderim iptal edildi', message: 'Sarf Malzemesi E2 otomatik gönderiminiz iptal edildi. Yeniden başlatmak isterseniz ürün sayfasından ekleyebilirsiniz.', type: 'AUTOSHIP_CANCELLED', isRead: false, createdAt: '2026-07-03T11:00:00' },
  { id: 'notif-8', userId: 'user-3', title: 'Kargoya verildi', message: 'Sipariş #ORD-006 kargoya verildi.', type: 'SHIPMENT_CREATED', isRead: true, createdAt: '2026-06-20T13:45:00' },
  { id: 'notif-9', userId: 'user-1', title: 'Sonraki gönderim hatırlatması', message: 'Günlük Kullanım Ürünü A2 otomatik gönderiminiz 5 gün içinde yenilenecek.', type: 'AUTOSHIP_REMINDER', isRead: false, createdAt: '2026-07-05T10:00:00' },
  { id: 'notif-10', userId: 'user-3', title: 'Ödeme başarılı', message: 'Yedek Parça E4 için ödemeniz alındı. Sipariş hazırlanıyor.', type: 'PAYMENT_SUCCESS', isRead: true, createdAt: '2026-06-10T09:00:00' },
];
