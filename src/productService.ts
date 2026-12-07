import { WEIGHTS, type Weight } from './config'
import { products, reviews, type Product, type ProductCollection, type ProductReview } from './products'
import { runApiOperation } from './api/apiClient'

export type ProductFilterOptions = {
  search: string
  categories: string[]
  weights: Weight[]
  availability: ('in-stock' | 'out-of-stock')[]
  types: ProductCollection[]
  minPrice: number
  maxPrice: number
  cardWeights: Record<string, Weight>
  sortMode: 'featured' | 'newest' | 'price-low' | 'price-high' | 'name' | 'best-selling'
}

export type ProductVariantDetails = {
  weight: Weight
  price?: number
  compareAt?: number
  stockCount?: number
  inStock: boolean
}

export function getProductById(productId: string, catalog: Product[] = products): Product | undefined {
  return catalog.find((product) => product.id === productId)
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

export function getProductReviews(productId: string, sourceReviews: ProductReview[] = reviews): ProductReview[] {
  return sourceReviews.filter((review) => review.productId === productId)
}

export function searchProducts(query: string, catalog: Product[], signal?: AbortSignal): Promise<Product[]> {
  const normalizedQuery = query.trim().toLocaleLowerCase()
  return runApiOperation('search', 'suggestions', () => catalog.filter((product) =>
    `${product.name} ${product.category} ${product.flavor} ${product.description}`
      .toLocaleLowerCase()
      .includes(normalizedQuery),
  ), { method: 'POST', body: { query }, signal })
}

export function filterCatalog(catalog: Product[], filters: ProductFilterOptions): Product[] {
  const query = filters.search.trim().toLocaleLowerCase()
  const filtered = catalog.filter((product) => {
    const searchableText = `${product.name} ${product.category} ${product.flavor} ${product.description}`.toLocaleLowerCase()
    const matchesSearch = !query || searchableText.includes(query)
    const matchesCategory = !filters.categories.length || filters.categories.includes(product.category)
    const matchesWeight = !filters.weights.length || filters.weights.some((weight) => product.prices[weight] !== undefined)
    const priceWeights = filters.weights.length ? filters.weights : [filters.cardWeights[product.id] ?? '500g']
    const matchesPrice = priceWeights.some((weight) => product.prices[weight] >= filters.minPrice && product.prices[weight] <= filters.maxPrice)
    const availability = product.inStock ? 'in-stock' : 'out-of-stock'
    const matchesAvailability = !filters.availability.length || filters.availability.includes(availability)
    const matchesType = !filters.types.length || filters.types.some((type) => product.collections.includes(type))
    return matchesSearch && matchesCategory && matchesWeight && matchesPrice && matchesAvailability && matchesType
  })

  return filtered.sort((a, b) => {
    const weightA = filters.weights[0] ?? filters.cardWeights[a.id] ?? '500g'
    const weightB = filters.weights[0] ?? filters.cardWeights[b.id] ?? '500g'
    switch (filters.sortMode) {
      case 'newest':
        return b.newestRank - a.newestRank || a.name.localeCompare(b.name)
      case 'price-low':
        return a.prices[weightA] - b.prices[weightB] || a.name.localeCompare(b.name)
      case 'price-high':
        return b.prices[weightB] - a.prices[weightA] || a.name.localeCompare(b.name)
      case 'name':
        return a.name.localeCompare(b.name)
      case 'best-selling':
        return (a.bestSellerRank ?? Number.MAX_SAFE_INTEGER) - (b.bestSellerRank ?? Number.MAX_SAFE_INTEGER) || a.name.localeCompare(b.name)
      case 'featured':
      default:
        return (a.featuredRank ?? Number.MAX_SAFE_INTEGER) - (b.featuredRank ?? Number.MAX_SAFE_INTEGER) || a.name.localeCompare(b.name)
    }
  })
}

export function filterProducts(catalog: Product[], filters: ProductFilterOptions, signal?: AbortSignal): Promise<Product[]> {
  return runApiOperation('search', 'filters', () => filterCatalog(catalog, filters), {
    method: 'POST',
    body: filters,
    signal,
  })
}
