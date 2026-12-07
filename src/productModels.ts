import type { Weight } from './config'

export interface Product {
  id: string
  name: string
  category: string
  flavor: string
  description: string
  sku?: string
  fullDescription?: string
  image: string
  alternateImage?: string
  galleryImages?: string[]
  prices: Record<Weight, number>
  mrpByWeight?: Partial<Record<Weight, number>>
  compareAt?: Partial<Record<Weight, number>>
  homepageCompareAt?: Partial<Record<Weight, number>>
  homepageSampleRating?: number
  badge?: string
  accent: string
  inStock: boolean
  stockByWeight?: Partial<Record<Weight, number>>
  availableWeights?: Weight[]
  netWeight?: string
  isSample?: boolean
  collections: ProductCollection[]
  newestRank: number
  bestSellerRank?: number
  featuredRank?: number
  ingredients?: string[]
  nutrition?: ProductNutrition
  healthBenefits?: string[]
  dietaryInformation?: string
  shelfLife?: string
  storageInstructions?: string
  countryOfOrigin?: string
  manufacturerDetails?: string
  tags?: string[]
  faqs?: ProductFaq[]
}

export interface ProductNutrition {
  calories?: string
  protein?: string
  carbohydrates?: string
  fat?: string
  additional?: { label: string; value: string }[]
}

export interface ProductFaq {
  question: string
  answer: string
}

export type ProductCollection = 'trending' | 'new-arrival' | 'best-seller' | 'featured'

export interface ProductReview {
  productId: string
  rating: number
  quote: string
  author: string
  title?: string
  location?: string
  profilePhoto?: string
  images?: string[]
  date?: string
  verifiedPurchase?: boolean
}

export type ProductReviewSummary = {
  averageRating: number
  reviewCount: number
}
