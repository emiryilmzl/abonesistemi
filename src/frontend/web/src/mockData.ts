export type Category = {
  id: string
  name: string
  description: string
  imageUrl: string
}

export type CatalogProduct = {
  id: string
  categoryId: string
  name: string
  description: string
  price: number
  imageUrl: string
  recommendedFrequencyWeeks: number
  recommendedFrequency: string
  badge: string
}

export const categories: Category[] = [
  {
    id: 'cat-a',
    name: 'Category A',
    description: 'Essentials delivered regularly for every household.',
    imageUrl: 'https://images.unsplash.com/photo-1503341455253-b2e723bb3dbb?auto=format&fit=crop&w=900&q=80',
  },
  {
    id: 'cat-b',
    name: 'Category B',
    description: 'Premium care items for a smoother monthly routine.',
    imageUrl: 'https://images.unsplash.com/photo-1512621776951-a57141f2eefd?auto=format&fit=crop&w=900&q=80',
  },
  {
    id: 'cat-c',
    name: 'Category C',
    description: 'Add-on goods that pair perfectly with any recurring order.',
    imageUrl: 'https://images.unsplash.com/photo-1495121605193-b116b5b9c5d9?auto=format&fit=crop&w=900&q=80',
  },
  {
    id: 'cat-d',
    name: 'Category D',
    description: 'Reserve popular products with priority inventory for subscribers.',
    imageUrl: 'https://images.unsplash.com/photo-1512428559087-560fa5ceab42?auto=format&fit=crop&w=900&q=80',
  },
]

export const products: CatalogProduct[] = [
  {
    id: 'prod-a1',
    categoryId: 'cat-a',
    name: 'Product A1',
    description: 'Daily essentials bundle with a flexible refill cadence.',
    price: 29.99,
    imageUrl: 'https://images.unsplash.com/photo-1518413583251-2d2942e5c1e0?auto=format&fit=crop&w=900&q=80',
    recommendedFrequencyWeeks: 4,
    recommendedFrequency: '4 weeks',
    badge: 'Most popular',
  },
  {
    id: 'prod-a2',
    categoryId: 'cat-a',
    name: 'Product A2',
    description: 'A compact refill pack made for monthly rotation.',
    price: 18.5,
    imageUrl: 'https://images.unsplash.com/photo-1518893062-2a1c50f5927f?auto=format&fit=crop&w=900&q=80',
    recommendedFrequencyWeeks: 8,
    recommendedFrequency: '8 weeks',
    badge: 'Weekly favorite',
  },
  {
    id: 'prod-b1',
    categoryId: 'cat-b',
    name: 'Product B1',
    description: 'Premium care essentials with subscriber-only access.',
    price: 42.0,
    imageUrl: 'https://images.unsplash.com/photo-1519585796061-2a8f2e6f2961?auto=format&fit=crop&w=900&q=80',
    recommendedFrequencyWeeks: 6,
    recommendedFrequency: '6 weeks',
    badge: 'Reserved stock',
  },
  {
    id: 'prod-b2',
    categoryId: 'cat-b',
    name: 'Product B2',
    description: 'A luxury item designed to arrive before you run out.',
    price: 56.75,
    imageUrl: 'https://images.unsplash.com/photo-1495121605193-b116b5b9c5d9?auto=format&fit=crop&w=900&q=80',
    recommendedFrequencyWeeks: 12,
    recommendedFrequency: '12 weeks',
    badge: 'Intro offer',
  },
  {
    id: 'prod-c1',
    categoryId: 'cat-c',
    name: 'Product C1',
    description: 'One-time add-on for a fuller shipment experience.',
    price: 14.25,
    imageUrl: 'https://images.unsplash.com/photo-1512406813721-aa8f315ee04e?auto=format&fit=crop&w=900&q=80',
    recommendedFrequencyWeeks: 4,
    recommendedFrequency: '4 weeks',
    badge: 'Perfect add-on',
  },
  {
    id: 'prod-c2',
    categoryId: 'cat-c',
    name: 'Product C2',
    description: 'Flexible refill item you can add or remove any time.',
    price: 11.9,
    imageUrl: 'https://images.unsplash.com/photo-1515169067867-1f09f0665b55?auto=format&fit=crop&w=900&q=80',
    recommendedFrequencyWeeks: 2,
    recommendedFrequency: '2 weeks',
    badge: 'Easy refill',
  },
  {
    id: 'prod-d1',
    categoryId: 'cat-d',
    name: 'Product D1',
    description: 'Reserve this item with your Autoship order for priority delivery.',
    price: 38.5,
    imageUrl: 'https://images.unsplash.com/photo-1503341455253-b2e723bb3dbb?auto=format&fit=crop&w=900&q=80',
    recommendedFrequencyWeeks: 8,
    recommendedFrequency: '8 weeks',
    badge: 'Priority access',
  },
]

export function getCategoryById(id: string) {
  return categories.find((category) => category.id === id)
}

export function getProductById(id: string) {
  return products.find((product) => product.id === id)
}

export function getProductsByCategory(categoryId: string) {
  return products.filter((product) => product.categoryId === categoryId)
}
