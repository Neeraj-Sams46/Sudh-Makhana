import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from 'react'
import { COUPONS } from '../config'
import { DEMO_REVIEWS } from '../demoReviews'
import { products as mockProducts, reviews as mockReviews, type Product, type ProductReview } from '../products'
import { getHeroSlides, type HeroSlide } from '../heroSlides'
import { isMockMode, runApiOperation } from './apiClient'

export type StoreCoupon = (typeof COUPONS)[number]

export type StoreData = {
  products: Product[]
  categories: string[]
  reviews: ProductReview[]
  featuredReviews: ProductReview[]
  coupons: StoreCoupon[]
  homeSlides: HeroSlide[]
}

type StoreDataContextValue = StoreData & {
  apiError: string
  featuredReviewsAreMock: boolean
}

const mockStoreData: StoreData = {
  products: mockProducts,
  categories: [...new Set(mockProducts.map((product) => product.category))],
  reviews: mockReviews,
  featuredReviews: DEMO_REVIEWS,
  coupons: [...COUPONS],
  homeSlides: getHeroSlides(mockProducts),
}

const emptyStoreData: StoreData = {
  products: [],
  categories: [],
  reviews: [],
  featuredReviews: [],
  coupons: [],
  homeSlides: [],
}

const StoreDataContext = createContext<StoreDataContextValue | null>(null)

async function loadStoreData(): Promise<StoreData> {
  const [products, categories, reviews, featuredReviews, coupons, homeSlides] = await Promise.all([
    runApiOperation('products', 'list', () => mockProducts),
    runApiOperation('categories', 'list', () => mockStoreData.categories),
    runApiOperation('reviews', 'list', () => mockReviews),
    runApiOperation('reviews', 'featured', () => DEMO_REVIEWS),
    runApiOperation('coupons', 'list', () => [...COUPONS]),
    runApiOperation('content', 'home', () => mockStoreData.homeSlides),
  ])
  return { products, categories, reviews, featuredReviews, coupons, homeSlides }
}

export function StoreDataProvider({ children }: { children: ReactNode }) {
  const [data, setData] = useState<StoreData>(() => isMockMode() ? mockStoreData : emptyStoreData)
  const [apiError, setApiError] = useState('')

  useEffect(() => {
    let active = true
    loadStoreData().then((nextData) => {
      if (active) {
        setData(nextData)
        setApiError('')
      }
    }).catch((error: unknown) => {
      if (!active) return
      const message = error instanceof Error ? error.message : 'Store data could not be loaded.'
      console.error('Store data request failed:', error)
      setApiError(message)
    })
    return () => { active = false }
  }, [])

  const value = useMemo(() => ({ ...data, apiError, featuredReviewsAreMock: isMockMode() }), [data, apiError])
  return <StoreDataContext.Provider value={value}>{children}</StoreDataContext.Provider>
}

export function useStoreData(): StoreDataContextValue {
  const value = useContext(StoreDataContext)
  if (!value) throw new Error('useStoreData must be used inside StoreDataProvider.')
  return value
}
