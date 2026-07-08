import { createContext, useContext, useEffect, useMemo, useState } from 'react'
import type { CatalogProduct } from './mockData'

export type CartLine = {
  product: CatalogProduct
  quantity: number
  mode: 'one-time' | 'subscribe'
  frequencyWeeks?: number
  nextShipmentDate?: string
  recurringDiscountRate?: number
  firstOrderDiscountRate?: number
}

type ShopContextValue = {
  cart: CartLine[]
  addOneTimeItem: (product: CatalogProduct) => void
  addSubscriptionItem: (product: CatalogProduct, frequencyWeeks: number) => void
  updateSubscription: (productId: string, changes: Partial<Pick<CartLine, 'frequencyWeeks' | 'nextShipmentDate' | 'mode'>>) => void
  removeItem: (productId: string) => void
  toggleSubscription: (productId: string, subscribe: boolean) => void
  clearCart: () => void
  addNotification: (message: string) => void
  notifications: string[]
}

const ShopContext = createContext<ShopContextValue | null>(null)

const SUBSCRIPTION_FREQUENCIES = [2, 4, 6, 8, 12, 16, 20, 24]

function getNextShipmentDate(weeks: number) {
  const date = new Date()
  date.setDate(date.getDate() + weeks * 7)
  return date.toISOString().slice(0, 10)
}

export function ShopProvider({ children }: { children: React.ReactNode }) {
  const [cart, setCart] = useState<CartLine[]>(() => {
    const raw = localStorage.getItem('shop-cart')
    return raw ? JSON.parse(raw) : []
  })
  const [notifications, setNotifications] = useState<string[]>(() => {
    const raw = localStorage.getItem('shop-notifications')
    return raw ? JSON.parse(raw) : []
  })

  useEffect(() => {
    localStorage.setItem('shop-cart', JSON.stringify(cart))
  }, [cart])

  useEffect(() => {
    localStorage.setItem('shop-notifications', JSON.stringify(notifications))
  }, [notifications])

  const value = useMemo<ShopContextValue>(() => ({
    cart,
    addOneTimeItem(product) {
      setCart((current) => {
        const existing = current.find((item) => item.product.id === product.id && item.mode === 'one-time')
        if (existing) {
          return current.map((item) => item === existing ? { ...item, quantity: item.quantity + 1 } : item)
        }
        return [...current, {
          product,
          quantity: 1,
          mode: 'one-time',
          firstOrderDiscountRate: 0,
          recurringDiscountRate: 0,
        }]
      })
    },
    addSubscriptionItem(product, frequencyWeeks) {
      setCart((current) => {
        const existing = current.find((item) => item.product.id === product.id && item.mode === 'subscribe')
        if (existing) {
          return current.map((item) => item === existing ? { ...item, quantity: item.quantity + 1 } : item)
        }
        return [...current, {
          product,
          quantity: 1,
          mode: 'subscribe',
          frequencyWeeks,
          nextShipmentDate: getNextShipmentDate(frequencyWeeks),
          firstOrderDiscountRate: 0.35,
          recurringDiscountRate: 0.08,
        }]
      })
    },
    updateSubscription(productId, changes) {
      setCart((current) => current.map((item) => item.product.id === productId ? { ...item, ...changes } : item))
    },
    removeItem(productId) {
      setCart((current) => current.filter((item) => item.product.id !== productId))
    },
    toggleSubscription(productId, subscribe) {
      setCart((current) => current.map((item) => {
        if (item.product.id !== productId) return item
        return {
          ...item,
          mode: subscribe ? 'subscribe' : 'one-time',
          frequencyWeeks: subscribe ? item.frequencyWeeks ?? item.product.recommendedFrequencyWeeks : undefined,
          nextShipmentDate: subscribe ? item.nextShipmentDate ?? getNextShipmentDate(item.frequencyWeeks ?? item.product.recommendedFrequencyWeeks) : undefined,
          firstOrderDiscountRate: subscribe ? 0.35 : 0,
          recurringDiscountRate: subscribe ? 0.08 : 0,
        }
      }))
    },
    clearCart() {
      setCart([])
    },
    addNotification(message) {
      setNotifications((current) => [message, ...current])
    },
    notifications,
  }), [cart, notifications])

  return <ShopContext.Provider value={value}>{children}</ShopContext.Provider>
}

export function useShop() {
  const value = useContext(ShopContext)
  if (!value) throw new Error('useShop must be used inside ShopProvider')
  return value
}

export const subscriptionFrequencies = SUBSCRIPTION_FREQUENCIES
