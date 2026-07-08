import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import type { CartItem, PurchaseType } from '../types/cart';
import type { Product } from '../types/product';
import { getProductById } from '../data/mockProducts';
import { todayISO, getNextMonthlyDate } from '../utils/dateUtils';

type CartState = {
  items: CartItem[];
  activeUserId: string | null;
  guestItems: CartItem[];
  byUserId: Record<string, CartItem[]>;
  setActiveUser: (userId: string | null, transferGuest?: boolean) => void;
  addToCart: (product: Product, quantity?: number) => void;
  removeItem: (itemId: string) => void;
  updateQuantity: (itemId: string, quantity: number) => void;
  setPurchaseType: (itemId: string, type: PurchaseType) => void;
  clearCart: () => void;
  getProduct: (productId: string) => Product | undefined;
};

export const useCartStore = create<CartState>()(
  persist(
    (set) => ({
      items: [],
      activeUserId: null,
      guestItems: [],
      byUserId: {},

      setActiveUser(userId, transferGuest = false) {
        set(state => {
          if (!userId) {
            return {
              activeUserId: null,
              guestItems: [],
              items: [],
            };
          }

          const userItems = state.byUserId[userId] ?? [];
          const nextItems = transferGuest && state.guestItems.length > 0
            ? mergeCartItems(userItems, state.guestItems)
            : userItems;

          return {
            activeUserId: userId,
            guestItems: transferGuest ? [] : state.guestItems,
            byUserId: { ...state.byUserId, [userId]: nextItems },
            items: nextItems,
          };
        });
      },

      addToCart(product, quantity = 1) {
        set(state => {
          // Aynı ürün zaten sepette mi?
          const existing = state.items.find(i => i.productId === product.id);
          const nextItems = existing
            ? state.items.map(i =>
              i.id === existing.id
                ? { ...i, quantity: Math.min(i.quantity + quantity, product.maxOrderQuantity) }
                : i
            )
            : [...state.items, {
              id: `cart-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
              productId: product.id,
              quantity: Math.min(quantity, product.maxOrderQuantity),
              purchaseType: 'ONE_TIME' as const,
            }];

          return syncScopedCart(state, nextItems);
        });
      },

      removeItem(itemId) {
        set(state => syncScopedCart(state, state.items.filter(i => i.id !== itemId)));
      },

      updateQuantity(itemId, quantity) {
        set(state => {
          const nextItems = state.items.map(i => {
            if (i.id !== itemId) return i;
            const product = getProductById(i.productId);
            const max = product?.maxOrderQuantity ?? 99;
            const min = product?.minOrderQuantity ?? 1;
            return { ...i, quantity: Math.max(min, Math.min(quantity, max)) };
          });
          return syncScopedCart(state, nextItems);
        });
      },

      setPurchaseType(itemId, type) {
        set(state => {
          const nextItems: CartItem[] = state.items.map(i => {
            if (i.id !== itemId) return i;
            const product = getProductById(i.productId);
            // Otomatik gönderime uygun değilse AUTOSHIP'e geçilemez
            if (type === 'AUTOSHIP' && (!product || !product.isAutoshipEligible)) return i;

            if (type === 'AUTOSHIP') {
              const today = todayISO();
              const nextDate = getNextMonthlyDate(today);
              return {
                ...i,
                purchaseType: 'AUTOSHIP' as const,
                autoshipDiscountPercent: product!.autoshipDiscountPercent,
                autoshipInterval: 'MONTHLY' as const,
                firstPaymentDate: today,
                nextBillingDate: nextDate.toISOString().slice(0, 10),
              };
            }
            // ONE_TIME'a dönüş
            return {
              ...i,
              purchaseType: 'ONE_TIME' as const,
              autoshipDiscountPercent: undefined,
              autoshipInterval: undefined,
              firstPaymentDate: undefined,
              nextBillingDate: undefined,
            };
          });
          return syncScopedCart(state, nextItems);
        });
      },

      clearCart() {
        set(state => syncScopedCart(state, []));
      },

      getProduct(productId) {
        return getProductById(productId);
      },
    }),
    { name: 'cart-store' }
  )
);

function syncScopedCart(state: CartState, items: CartItem[]) {
  if (state.activeUserId) {
    return {
      items,
      byUserId: { ...state.byUserId, [state.activeUserId]: items },
    };
  }

  return {
    items,
    guestItems: items,
  };
}

function mergeCartItems(baseItems: CartItem[], incomingItems: CartItem[]) {
  return incomingItems.reduce<CartItem[]>((merged, incoming) => {
    const product = getProductById(incoming.productId);
    const existing = merged.find(item => item.productId === incoming.productId && item.purchaseType === incoming.purchaseType);
    if (!existing) return [...merged, incoming];

    const max = product?.maxOrderQuantity ?? 99;
    return merged.map(item =>
      item.id === existing.id
        ? { ...item, quantity: Math.min(item.quantity + incoming.quantity, max) }
        : item
    );
  }, [...baseItems]);
}
