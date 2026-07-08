import type { Product } from '../types/product';
import type { CartItem } from '../types/cart';
import { mockSettings } from '../data/mockSettings';

/** Ürünün otomatik gönderim indirimli fiyatını hesaplar */
export function calculateAutoshipPrice(product: Product): number {
  if (!product.isAutoshipEligible || product.autoshipDiscountPercent <= 0) {
    return product.price;
  }
  return +(product.price * (1 - product.autoshipDiscountPercent / 100)).toFixed(2);
}

/** Sepetteki ürünlerin birim fiyatını döndürür (tek seferlik veya autoship) */
export function getItemUnitPrice(product: Product, purchaseType: 'ONE_TIME' | 'AUTOSHIP'): number {
  if (purchaseType === 'AUTOSHIP' && product.isAutoshipEligible) {
    return calculateAutoshipPrice(product);
  }
  return product.price;
}

/** Sepet ara toplamı (indirim uygulanmış fiyatlarla) */
export function calculateCartSubtotal(
  items: CartItem[],
  getProduct: (id: string) => Product | undefined
): number {
  return items.reduce((total, item) => {
    const product = getProduct(item.productId);
    if (!product) return total;
    const unitPrice = getItemUnitPrice(product, item.purchaseType);
    return total + unitPrice * item.quantity;
  }, 0);
}

/** Sepetteki toplam indirim tutarı */
export function calculateDiscountTotal(
  items: CartItem[],
  getProduct: (id: string) => Product | undefined
): number {
  return items.reduce((total, item) => {
    const product = getProduct(item.productId);
    if (!product) return total;
    if (item.purchaseType === 'AUTOSHIP' && product.isAutoshipEligible) {
      const discount = product.price - calculateAutoshipPrice(product);
      return total + discount * item.quantity;
    }
    return total;
  }, 0);
}

/** Kargo ücreti hesaplama */
export function calculateShippingTotal(
  items: CartItem[],
  getProduct: (id: string) => Product | undefined
): number {
  const subtotal = calculateCartSubtotal(items, getProduct);
  if (subtotal >= mockSettings.freeShippingThreshold) return 0;
  return mockSettings.shippingFee;
}

/** Ürün fiyatlarına KDV dahildir; sepette ayrıca KDV eklenmez. */
export function calculateTaxTotal(
  items: CartItem[],
  getProduct: (id: string) => Product | undefined
): number {
  void items;
  void getProduct;
  return 0;
}

/** Genel toplam */
export function calculateGrandTotal(
  items: CartItem[],
  getProduct: (id: string) => Product | undefined
): number {
  const subtotal = calculateCartSubtotal(items, getProduct);
  const shipping = calculateShippingTotal(items, getProduct);
  return +(subtotal + shipping).toFixed(2);
}

/** Para formatı (TL) */
export function formatCurrency(amount: number): string {
  return new Intl.NumberFormat('tr-TR', {
    style: 'currency',
    currency: 'TRY',
    minimumFractionDigits: 2,
  }).format(amount);
}

/** İndirim yüzdesini formatlı string olarak döndürür */
export function formatDiscount(percent: number): string {
  return `%${percent}`;
}
