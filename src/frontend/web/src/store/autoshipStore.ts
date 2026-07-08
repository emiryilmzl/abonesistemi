import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import type { AutoshipSubscription, AutoshipStatus } from '../types/autoship';
import type { Order } from '../types/order';
import type { PaymentAttempt } from '../types/payment';
import type { Notification } from '../types/notification';
import { mockAutoships } from '../data/mockAutoships';
import { mockOrders } from '../data/mockOrders';
import { mockPaymentAttempts } from '../data/mockPaymentAttempts';
import { mockNotifications } from '../data/mockNotifications';
import { getProductById } from '../data/mockProducts';
import { simulateRecurringPayment } from '../utils/mockPaymentUtils';
import { getNextMonthlyDate, isTodayOrBefore, todayISO } from '../utils/dateUtils';
import { generateOrderNumber } from '../utils/orderNumber';

type AutoshipState = {
  subscriptions: AutoshipSubscription[];
  orders: Order[];
  paymentAttempts: PaymentAttempt[];
  notifications: Notification[];

  // Müşteri aksiyonları
  pauseSubscription: (id: string) => void;
  resumeSubscription: (id: string) => void;
  cancelSubscription: (id: string) => void;
  updateSubscriptionQuantity: (id: string, quantity: number) => void;
  updateSubscriptionAddress: (id: string, addressId: string) => void;
  updateSubscriptionPayment: (id: string, paymentMethodId: string) => void;
  skipNextShipment: (id: string) => void;
  shipNow: (id: string) => void;

  // Checkout sonrası
  createAutoshipFromCheckout: (sub: AutoshipSubscription, order: Order, payment: PaymentAttempt) => void;
  addOrder: (order: Order) => void;
  addPaymentAttempt: (attempt: PaymentAttempt) => void;
  addNotification: (notification: Notification) => void;
  markNotificationRead: (id: string) => void;

  // Admin: Mock cron
  runDailyAutoshipPayments: () => { processed: number; successful: number; failed: number };
};

export const useAutoshipStore = create<AutoshipState>()(
  persist(
    (set, get) => ({
      subscriptions: [...mockAutoships],
      orders: [...mockOrders],
      paymentAttempts: [...mockPaymentAttempts],
      notifications: [...mockNotifications],

      pauseSubscription(id) {
        set(state => ({
          subscriptions: state.subscriptions.map(s =>
            s.id === id ? { ...s, status: 'PAUSED' as AutoshipStatus, pausedAt: todayISO() } : s
          ),
          notifications: [
            {
              id: `notif-${Date.now()}`,
              userId: state.subscriptions.find(s => s.id === id)?.userId ?? '',
              title: 'Otomatik gönderim duraklatıldı',
              message: 'Otomatik gönderiminiz duraklatıldı. İstediğiniz zaman tekrar aktif edebilirsiniz.',
              type: 'AUTOSHIP_PAUSED',
              isRead: false,
              createdAt: new Date().toISOString(),
            },
            ...state.notifications,
          ],
        }));
      },

      resumeSubscription(id) {
        set(state => ({
          subscriptions: state.subscriptions.map(s =>
            s.id === id ? { ...s, status: 'ACTIVE' as AutoshipStatus, pausedAt: undefined, nextBillingDate: getNextMonthlyDate(todayISO()).toISOString().slice(0, 10) } : s
          ),
        }));
      },

      cancelSubscription(id) {
        set(state => ({
          subscriptions: state.subscriptions.map(s =>
            s.id === id ? { ...s, status: 'CANCELLED' as AutoshipStatus, cancelledAt: todayISO() } : s
          ),
          notifications: [
            {
              id: `notif-${Date.now()}`,
              userId: state.subscriptions.find(s => s.id === id)?.userId ?? '',
              title: 'Otomatik gönderim iptal edildi',
              message: 'Otomatik gönderiminiz iptal edildi. Gelecek aylarda otomatik ödeme alınmaz ve ürün gönderilmez.',
              type: 'AUTOSHIP_CANCELLED',
              isRead: false,
              createdAt: new Date().toISOString(),
            },
            ...state.notifications,
          ],
        }));
      },

      updateSubscriptionQuantity(id, quantity) {
        set(state => ({
          subscriptions: state.subscriptions.map(s => {
            if (s.id !== id) return s;
            const product = getProductById(s.productId);
            const newQty = Math.max(1, Math.min(quantity, product?.maxOrderQuantity ?? 99));
            return { ...s, quantity: newQty };
          }),
        }));
      },

      updateSubscriptionAddress(id, addressId) {
        set(state => ({
          subscriptions: state.subscriptions.map(s =>
            s.id === id ? { ...s, shippingAddressId: addressId } : s
          ),
        }));
      },

      updateSubscriptionPayment(id, paymentMethodId) {
        set(state => ({
          subscriptions: state.subscriptions.map(s =>
            s.id === id ? { ...s, savedPaymentMethodId: paymentMethodId } : s
          ),
        }));
      },

      skipNextShipment(id) {
        set(state => ({
          subscriptions: state.subscriptions.map(s => {
            if (s.id !== id) return s;
            const newNext = getNextMonthlyDate(s.nextBillingDate);
            return {
              ...s,
              nextBillingDate: newNext.toISOString().slice(0, 10),
              nextShipmentDate: new Date(newNext.getTime() + 2 * 86400000).toISOString().slice(0, 10),
            };
          }),
        }));
      },

      shipNow(id) {
        const state = get();
        const sub = state.subscriptions.find(s => s.id === id);
        if (!sub || sub.status !== 'ACTIVE') return;
        const product = getProductById(sub.productId);
        if (!product) return;

        const result = simulateRecurringPayment(sub.id);
        const orderId = `ord-${Date.now()}`;
        const orderNumber = generateOrderNumber();

        if (result.success) {
          const newOrder: Order = {
            id: orderId,
            userId: sub.userId,
            orderNumber,
            orderType: 'AUTOSHIP_RENEWAL',
            items: [{
              id: `oi-${Date.now()}`,
              productId: sub.productId,
              productName: product.name,
              quantity: sub.quantity,
              unitPrice: sub.discountedPrice,
              discountPercent: sub.discountPercent,
              lineTotal: sub.discountedPrice * sub.quantity,
              purchaseType: 'AUTOSHIP',
            }],
            subtotal: sub.discountedPrice * sub.quantity,
            discountTotal: (sub.originalPrice - sub.discountedPrice) * sub.quantity,
            shippingTotal: 29.90,
            taxTotal: 0,
            grandTotal: +(sub.discountedPrice * sub.quantity + 29.90).toFixed(2),
            paymentStatus: 'PAID',
            orderStatus: 'PREPARING',
            createdAt: new Date().toISOString(),
          };

          set(state2 => ({
            orders: [...state2.orders, newOrder],
            subscriptions: state2.subscriptions.map(s =>
              s.id === id ? {
                ...s,
                lastBillingDate: todayISO(),
                nextBillingDate: getNextMonthlyDate(todayISO()).toISOString().slice(0, 10),
                nextShipmentDate: new Date(getNextMonthlyDate(todayISO()).getTime() + 2 * 86400000).toISOString().slice(0, 10),
              } : s
            ),
            paymentAttempts: [...state2.paymentAttempts, {
              id: `pa-${Date.now()}`,
              subscriptionId: sub.id,
              orderId,
              userId: sub.userId,
              amount: newOrder.grandTotal,
              status: 'SUCCESS',
              paymentType: 'AUTOSHIP_RENEWAL',
              paymentToken: result.token,
              createdAt: new Date().toISOString(),
            }],
            notifications: [{
              id: `notif-${Date.now()}`,
              userId: sub.userId,
              title: 'Ödeme başarılı',
              message: `${product.name} için ödemeniz başarıyla alındı. Siparişiniz hazırlanıyor.`,
              type: 'PAYMENT_SUCCESS',
              isRead: false,
              createdAt: new Date().toISOString(),
            }, ...state2.notifications],
          }));
        }
      },

      createAutoshipFromCheckout(sub, order, payment) {
        set(state => ({
          subscriptions: [...state.subscriptions, sub],
          orders: [...state.orders, order],
          paymentAttempts: [...state.paymentAttempts, payment],
        }));
      },

      addOrder(order) {
        set(state => ({ orders: [...state.orders, order] }));
      },

      addPaymentAttempt(attempt) {
        set(state => ({ paymentAttempts: [...state.paymentAttempts, attempt] }));
      },

      addNotification(notification) {
        set(state => ({ notifications: [notification, ...state.notifications] }));
      },

      markNotificationRead(id) {
        set(state => ({
          notifications: state.notifications.map(n => n.id === id ? { ...n, isRead: true } : n),
        }));
      },

      /**
       * Mock cron: Bugünün otomatik ödemelerini çalıştır.
       * Gerçek sistemde bu bir backend cron job olurdu.
       */
      runDailyAutoshipPayments() {
        const state = get();
        let processed = 0;
        let successful = 0;
        let failed = 0;

        const activeSubs = state.subscriptions.filter(
          s => s.status === 'ACTIVE' && isTodayOrBefore(s.nextBillingDate)
        );

        for (const sub of activeSubs) {
          processed++;
          const product = getProductById(sub.productId);
          if (!product) continue;

          const result = simulateRecurringPayment(sub.id);
          const orderId = `ord-${Date.now()}-${processed}`;
          const orderNumber = generateOrderNumber();

          if (result.success) {
            successful++;
            const newOrder: Order = {
              id: orderId,
              userId: sub.userId,
              orderNumber,
              orderType: 'AUTOSHIP_RENEWAL',
              items: [{
                id: `oi-${Date.now()}-${processed}`,
                productId: sub.productId,
                productName: product.name,
                quantity: sub.quantity,
                unitPrice: sub.discountedPrice,
                discountPercent: sub.discountPercent,
                lineTotal: sub.discountedPrice * sub.quantity,
                purchaseType: 'AUTOSHIP',
              }],
              subtotal: sub.discountedPrice * sub.quantity,
              discountTotal: (sub.originalPrice - sub.discountedPrice) * sub.quantity,
              shippingTotal: 29.90,
              taxTotal: 0,
              grandTotal: +(sub.discountedPrice * sub.quantity + 29.90).toFixed(2),
              paymentStatus: 'PAID',
              orderStatus: 'PREPARING',
              createdAt: new Date().toISOString(),
            };

            set(s => ({
              orders: [...s.orders, newOrder],
              subscriptions: s.subscriptions.map(x =>
                x.id === sub.id ? {
                  ...x,
                  lastBillingDate: todayISO(),
                  nextBillingDate: getNextMonthlyDate(todayISO()).toISOString().slice(0, 10),
                  nextShipmentDate: new Date(getNextMonthlyDate(todayISO()).getTime() + 2 * 86400000).toISOString().slice(0, 10),
                } : x
              ),
              paymentAttempts: [...s.paymentAttempts, {
                id: `pa-${Date.now()}-${processed}`,
                subscriptionId: sub.id,
                orderId,
                userId: sub.userId,
                amount: newOrder.grandTotal,
                status: 'SUCCESS',
                paymentType: 'AUTOSHIP_RENEWAL',
                paymentToken: result.token,
                createdAt: new Date().toISOString(),
              }],
              notifications: [{
                id: `notif-${Date.now()}-${processed}`,
                userId: sub.userId,
                title: 'Ödeme başarılı',
                message: `${product.name} için aylık ödemeniz başarıyla alındı. Siparişiniz hazırlanıyor.`,
                type: 'PAYMENT_SUCCESS',
                isRead: false,
                createdAt: new Date().toISOString(),
              }, ...s.notifications],
            }));
          } else {
            failed++;
            set(s => ({
              subscriptions: s.subscriptions.map(x =>
                x.id === sub.id ? { ...x, status: 'PAYMENT_FAILED' as AutoshipStatus } : x
              ),
              paymentAttempts: [...s.paymentAttempts, {
                id: `pa-${Date.now()}-${processed}`,
                subscriptionId: sub.id,
                userId: sub.userId,
                amount: sub.discountedPrice * sub.quantity,
                status: 'FAILED',
                paymentType: 'AUTOSHIP_RENEWAL',
                paymentToken: sub.savedPaymentMethodId,
                failureReason: result.failureReason,
                createdAt: new Date().toISOString(),
              }],
              notifications: [{
                id: `notif-${Date.now()}-${processed}`,
                userId: sub.userId,
                title: 'Ödeme başarısız',
                message: `${product.name} için aylık ödeme alınamadı. Neden: ${result.failureReason}. Lütfen kart bilgilerinizi kontrol edin.`,
                type: 'PAYMENT_FAILED',
                isRead: false,
                createdAt: new Date().toISOString(),
              }, ...s.notifications],
            }));
          }
        }

        return { processed, successful, failed };
      },
    }),
    { name: 'autoship-store' }
  )
);
