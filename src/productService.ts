import { WEIGHTS, type Weight } from './config'
import { products, reviews, type Product, type ProductReview } from './products'

export type ProductVariantDetails = {
  weight: Weight
  price?: number
  compareAt?: number
  stockCount?: number
  inStock: boolean
}

export function getProductById(productId: string): Product | undefined {
  return products.find((product) => product.id === productId)
}

export function getProductImages(product: Product): string[] {
  return Array.from(new Set([product.image, ...(product.galleryImages ?? [])].filter(Boolean)))
}

export function getAvailableProductWeights(product: Product): Weight[] {
  if (product.isSample) return []
  const configuredWeights = product.availableWeights ?? WEIGHTS
  return configuredWeights.filter((weight) => Number.isFinite(product.prices[weight]))
}

export function getProductVariantDetails(product: Product, weight: Weight): ProductVariantDetails {
  const isConfiguredWeight = getAvailableProductWeights(product).includes(weight)
  const price = isConfiguredWeight ? product.prices[weight] : undefined
  const candidateCompareAt = price === undefined
    ? undefined
    : product.mrpByWeight?.[weight] ?? product.compareAt?.[weight] ?? product.homepageCompareAt?.[weight]
  const compareAt = candidateCompareAt !== undefined && price !== undefined && candidateCompareAt > price ? candidateCompareAt : undefined
  const stockCount = product.stockByWeight?.[weight]

  return {
    weight,
    price,
    compareAt,
    stockCount,
    inStock: Boolean(price !== undefined && product.inStock && (stockCount === undefined || stockCount > 0)),
  }
}

export function getProductReviews(productId: string): ProductReview[] {
  return reviews.filter((review) => review.productId === productId)
}
