import type { Weight } from './config'

const sharedAlternateImage = '/hero-roasted-makhana.svg'

export interface Product {
  id: string
  name: string
  category: string
  flavor: string
  description: string
  image: string
  alternateImage?: string
  prices: Record<Weight, number>
  compareAt?: Partial<Record<Weight, number>>
  homepageCompareAt?: Partial<Record<Weight, number>>
  homepageSampleRating?: number
  badge?: string
  accent: string
  inStock: boolean
  collections: ProductCollection[]
  newestRank: number
  bestSellerRank?: number
  featuredRank?: number
  ingredients?: string[]
  nutrition?: { label: string; value: string }[]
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
  date?: string
  verifiedPurchase?: boolean
}

const configuredProducts: Product[] = [
  {
    id: 'classic',
    name: 'Himalayan Pink Salt',
    category: 'Classic',
    flavor: 'Himalayan pink salt',
    description: 'Lightly kissed with pink salt. A lovely everyday kind of crunch.',
    image: '/makhana-roasted-phool.jpg',
    alternateImage: sharedAlternateImage,
    prices: { '500g': 599, '1kg': 1099, '2kg': 2099, '3kg': 3099, '4kg': 3999, '5kg': 4899 },
    homepageCompareAt: { '500g': 799, '1kg': 1399, '2kg': 2699, '3kg': 3999, '4kg': 4999, '5kg': 6199 },
    homepageSampleRating: 4.8,
    accent: '#e8d8bc',
    inStock: true,
    collections: ['trending', 'best-seller', 'featured'],
    newestRank: 1,
    bestSellerRank: 1,
    featuredRank: 3,
  },
  {
    id: 'peri-peri',
    name: 'Peri Peri Pop',
    category: 'Peri Peri',
    flavor: 'Peri peri',
    description: 'A little heat, a lot of happy. Our most delicious plot twist.',
    image: '/product-peri-peri.svg',
    alternateImage: sharedAlternateImage,
    prices: { '500g': 639, '1kg': 1179, '2kg': 2259, '3kg': 3339, '4kg': 4299, '5kg': 5259 },
    homepageCompareAt: { '500g': 899, '1kg': 1599, '2kg': 2999, '3kg': 4499, '4kg': 5799, '5kg': 6999 },
    homepageSampleRating: 4.6,
    badge: 'A little spicy',
    accent: '#e8c9a9',
    inStock: true,
    collections: ['trending', 'best-seller'],
    newestRank: 2,
    bestSellerRank: 2,
  },
  {
    id: 'masala',
    name: 'Garden Masala',
    category: 'Masala',
    flavor: 'Garden masala',
    description: 'A warming blend of Indian spices, made for slow evenings.',
    image: '/makhana-masala.jpg',
    alternateImage: sharedAlternateImage,
    prices: { '500g': 639, '1kg': 1179, '2kg': 2259, '3kg': 3339, '4kg': 4299, '5kg': 5259 },
    homepageCompareAt: { '500g': 849, '1kg': 1549, '2kg': 2949, '3kg': 4299, '4kg': 5499, '5kg': 6699 },
    homepageSampleRating: 4.5,
    accent: '#d9c7a6',
    inStock: true,
    collections: ['trending', 'featured'],
    newestRank: 3,
    featuredRank: 1,
  },
  {
    id: 'cheese',
    name: 'Cheddar Cloud',
    category: 'Cheese',
    flavor: 'Cheddar cheese',
    description: 'The cozy, cheesy favorite. All the comfort, none of the fuss.',
    image: '/product-cheese.svg',
    alternateImage: sharedAlternateImage,
    prices: { '500g': 679, '1kg': 1249, '2kg': 2399, '3kg': 3549, '4kg': 4569, '5kg': 5589 },
    homepageCompareAt: { '500g': 899, '1kg': 1649, '2kg': 3149, '3kg': 4649, '4kg': 5999, '5kg': 7299 },
    homepageSampleRating: 3.2,
    accent: '#e8d8a8',
    inStock: true,
    collections: ['new-arrival'],
    newestRank: 5,
  },
  {
    id: 'chocolate',
    name: 'Cocoa Daydream',
    category: 'Chocolate',
    flavor: 'Cocoa chocolate',
    description: 'A playful cocoa-dusted crunch for your sweeter moments.',
    image: '/product-chocolate.svg',
    alternateImage: sharedAlternateImage,
    prices: { '500g': 719, '1kg': 1329, '2kg': 2559, '3kg': 3789, '4kg': 4879, '5kg': 5969 },
    homepageCompareAt: { '500g': 999, '1kg': 1799, '2kg': 3499, '3kg': 5199, '4kg': 6699, '5kg': 8199 },
    homepageSampleRating: 4.7,
    badge: 'Sweet treat',
    accent: '#d8bda8',
    inStock: true,
    collections: ['new-arrival', 'featured'],
    newestRank: 4,
    featuredRank: 2,
  },
]

type SampleProductCategory = 'Classic' | 'Peri Peri' | 'Masala' | 'Cheese' | 'Chocolate'
type SampleProductDefinition = Pick<Product, 'id' | 'name' | 'category' | 'flavor' | 'description'>
type SampleImagePalette = { background: string; pouch: string; accent: string }

const sampleProductDefinitions: (SampleProductDefinition & { category: SampleProductCategory })[] = [
  { id: 'sample-sea-salt-pepper', name: 'Sea Salt & Cracked Pepper', category: 'Classic', flavor: 'Sea salt and cracked pepper', description: 'Sample listing. A savory, peppery twist on a light makhana crunch.' },
  { id: 'sample-garden-herb', name: 'Garden Herb Classic', category: 'Classic', flavor: 'Garden herbs', description: 'Sample listing. A gentle herb blend for an easy, savory snack.' },
  { id: 'sample-lightly-salted', name: 'Roasted Lightly Salted', category: 'Classic', flavor: 'Lightly salted', description: 'Sample listing. A simple, lightly salted take on the classic crunch.' },
  { id: 'sample-chilli-lime', name: 'Chilli Lime Kick', category: 'Peri Peri', flavor: 'Chilli and lime', description: 'Sample listing. A tangy citrus note meets a warm chilli finish.' },
  { id: 'sample-smoky-peri', name: 'Smoky Peri Peri', category: 'Peri Peri', flavor: 'Smoky peri peri', description: 'Sample listing. A smoky take on a familiar peri peri favorite.' },
  { id: 'sample-tomato-peri', name: 'Tomato Peri Pop', category: 'Peri Peri', flavor: 'Tomato peri peri', description: 'Sample listing. Bright tomato flavor with a gentle peri peri kick.' },
  { id: 'sample-achari-twist', name: 'Achari Twist', category: 'Masala', flavor: 'Achari masala', description: 'Sample listing. A tangy pickle-spice inspired seasoning for a bold bite.' },
  { id: 'sample-pudina-masala', name: 'Pudina Masala', category: 'Masala', flavor: 'Mint masala', description: 'Sample listing. Cool mint notes meet a savory Indian spice blend.' },
  { id: 'sample-tandoori-spice', name: 'Tandoori Spice', category: 'Masala', flavor: 'Tandoori masala', description: 'Sample listing. A warming tandoori-inspired seasoning with a mellow finish.' },
  { id: 'sample-chaat-masala', name: 'Chaat Masala Crunch', category: 'Masala', flavor: 'Chaat masala', description: 'Sample listing. A tangy, savory chaat-inspired crunch for snack time.' },
  { id: 'sample-smoked-cheddar', name: 'Smoked Cheddar', category: 'Cheese', flavor: 'Smoked cheddar cheese', description: 'Sample listing. A cozy cheddar-style flavor with a hint of smoke.' },
  { id: 'sample-chilli-cheese', name: 'Chilli Cheese Crunch', category: 'Cheese', flavor: 'Chilli cheese', description: 'Sample listing. Creamy cheese notes with a little warmth from chilli.' },
  { id: 'sample-herb-cheese', name: 'Creamy Herb Cheese', category: 'Cheese', flavor: 'Herb cheese', description: 'Sample listing. A mellow cheese-style seasoning brightened with herbs.' },
  { id: 'sample-dark-cocoa', name: 'Dark Cocoa Crunch', category: 'Chocolate', flavor: 'Dark cocoa', description: 'Sample listing. A deeper cocoa-style flavor for a sweet snack moment.' },
  { id: 'sample-cocoa-cinnamon', name: 'Cocoa Cinnamon', category: 'Chocolate', flavor: 'Cocoa and cinnamon', description: 'Sample listing. Cocoa-style sweetness meets a soft cinnamon note.' },
  { id: 'sample-mocha-cocoa', name: 'Mocha Cocoa', category: 'Chocolate', flavor: 'Mocha cocoa', description: 'Sample listing. A coffee-inspired cocoa flavor with a gentle roasted note.' },
]

const sampleImagePalettes: SampleImagePalette[] = [
  { background: '#f5eddc', pouch: '#31563d', accent: '#b98a46' },
  { background: '#eaf0e6', pouch: '#5c7951', accent: '#93ad78' },
  { background: '#f3eadc', pouch: '#9b8762', accent: '#e5d6b7' },
  { background: '#f6eadf', pouch: '#9c5036', accent: '#d4a84e' },
  { background: '#eadfd2', pouch: '#6f3a2a', accent: '#be7045' },
  { background: '#f5e6db', pouch: '#b34738', accent: '#e6a14a' },
  { background: '#f2ebd6', pouch: '#7d5830', accent: '#c78c42' },
  { background: '#e5eee5', pouch: '#34725a', accent: '#8ebc88' },
  { background: '#f3e4d7', pouch: '#9a4933', accent: '#d68c54' },
  { background: '#f7e9d8', pouch: '#b86038', accent: '#e3b24d' },
  { background: '#f2e8d0', pouch: '#97703d', accent: '#d1a342' },
  { background: '#f2e2d9', pouch: '#a84437', accent: '#d9894b' },
  { background: '#e9eee2', pouch: '#697a45', accent: '#c2b264' },
  { background: '#e8ddd7', pouch: '#56362e', accent: '#a9785a' },
  { background: '#f1e5d8', pouch: '#80573e', accent: '#bd8b52' },
  { background: '#ebe3dc', pouch: '#56453a', accent: '#a8896d' },
]

function escapeSvgText(value: string): string {
  return value.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
}

function createSampleProductImage(product: SampleProductDefinition, index: number): { image: string; accent: string } {
  const palette = sampleImagePalettes[index]
  if (!palette) throw new Error(`Missing sample image palette for ${product.id}`)

  const lines: string[] = []
  for (const word of product.name.split(' ')) {
    const lastLine = lines[lines.length - 1]
    if (!lastLine || `${lastLine} ${word}`.length > 18) lines.push(word)
    else lines[lines.length - 1] = `${lastLine} ${word}`
  }
  const nameMarkup = lines.slice(0, 2).map((line, lineIndex) =>
    `<tspan x="320" dy="${lineIndex ? 27 : 0}">${escapeSvgText(line)}</tspan>`,
  ).join('')
  const puffs = [[274, 326], [313, 311], [352, 326], [294, 355], [336, 359]].map(([x, y], puffIndex) => {
    const offset = ((index + puffIndex) % 3 - 1) * 5
    const radius = 13 + ((index + puffIndex) % 3)
    return `<g><ellipse cx="${x + offset}" cy="${y}" rx="${radius}" ry="${radius - 2}" fill="#f4ead8" stroke="#d7c3a5" stroke-width="2"/><circle cx="${x + offset - 3}" cy="${y - 2}" r="2" fill="${palette.accent}"/></g>`
  }).join('')
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="640" height="480" viewBox="0 0 640 480">
    <defs><linearGradient id="bg" x2="0" y2="1"><stop stop-color="${palette.background}"/><stop offset="1" stop-color="#fffaf1"/></linearGradient><linearGradient id="pack" x2="1" y2="1"><stop stop-color="${palette.pouch}"/><stop offset="1" stop-color="${palette.pouch}" stop-opacity=".82"/></linearGradient><filter id="shadow" x="-.2" y="-.2" width="1.4" height="1.5"><feDropShadow dx="0" dy="12" stdDeviation="12" flood-color="#493a2a" flood-opacity=".18"/></filter></defs>
    <rect width="640" height="480" fill="url(#bg)"/><circle cx="105" cy="96" r="72" fill="${palette.accent}" opacity=".14"/><circle cx="530" cy="365" r="104" fill="${palette.pouch}" opacity=".08"/>
    <path d="M210 78 Q320 94 430 78 L447 410 Q320 432 193 410 Z" fill="url(#pack)" stroke="#493a2a" stroke-opacity=".13" stroke-width="3" filter="url(#shadow)"/>
    <path d="M216 96 Q320 109 424 96 M219 111 Q320 123 421 111" fill="none" stroke="${palette.accent}" stroke-opacity=".75" stroke-width="3"/>
    <rect x="232" y="133" width="176" height="24" rx="12" fill="${palette.accent}"/><text x="320" y="149" fill="#fffaf1" font-family="Arial,sans-serif" font-size="12" font-weight="700" letter-spacing="2" text-anchor="middle">SUDH MAKHANA</text>
    <text x="320" y="185" fill="#fffaf1" font-family="Arial,sans-serif" font-size="11" letter-spacing="2" text-anchor="middle">${escapeSvgText(product.category.toUpperCase())} FLAVOR</text>
    <text x="320" y="224" fill="#fffaf1" font-family="Georgia,serif" font-size="22" font-weight="600" text-anchor="middle">${nameMarkup}</text>
    <path d="M283 270 Q320 239 357 270" fill="none" stroke="${palette.accent}" stroke-width="2" stroke-linecap="round"/><circle cx="320" cy="270" r="4" fill="${palette.accent}"/>
    ${puffs}
    <text x="320" y="394" fill="#fffaf1" font-family="Arial,sans-serif" font-size="10" letter-spacing="2" text-anchor="middle">SAMPLE FLAVOR · 500g</text>
    <text x="320" y="456" fill="${palette.pouch}" font-family="Arial,sans-serif" font-size="11" letter-spacing="3" text-anchor="middle">A MINDFUL LITTLE CRUNCH</text>
  </svg>`

  return {
    image: `data:image/svg+xml;charset=UTF-8,${encodeURIComponent(svg)}`,
    accent: palette.background,
  }
}

const sampleProducts: Product[] = sampleProductDefinitions.map((definition, index) => {
  const priceProfile = configuredProducts.find((product) => product.category === definition.category)
  if (!priceProfile) throw new Error(`Missing sample price profile for ${definition.category}`)
  const artwork = createSampleProductImage(definition, index)

  return {
    ...definition,
    image: artwork.image,
    prices: priceProfile.prices,
    compareAt: priceProfile.homepageCompareAt,
    homepageCompareAt: priceProfile.homepageCompareAt,
    badge: 'Sample listing',
    accent: artwork.accent,
    inStock: true,
    collections: [],
    newestRank: index - sampleProductDefinitions.length,
  }
})

export const products: Product[] = [...configuredProducts, ...sampleProducts]

function completeHomepageCollection(
  collection: ProductCollection,
  compare: (left: Product, right: Product) => number = () => 0,
): Product[] {
  const assignedProducts = products.filter((product) => product.collections.includes(collection)).sort(compare)
  const assignedIds = new Set(assignedProducts.map((product) => product.id))
  const remainingProducts = products.filter((product) => !assignedIds.has(product.id)).sort(compare)
  return [...assignedProducts, ...remainingProducts].slice(0, 5)
}

export const trendingProducts = completeHomepageCollection('trending')
export const newArrivalProducts = completeHomepageCollection('new-arrival', (a, b) => b.newestRank - a.newestRank)
export const bestSellerProducts = completeHomepageCollection('best-seller', (a, b) => (a.bestSellerRank ?? Infinity) - (b.bestSellerRank ?? Infinity))
export const featuredProducts = completeHomepageCollection('featured', (a, b) => (a.featuredRank ?? Infinity) - (b.featuredRank ?? Infinity))

export const reviews: ProductReview[] = []

export type ProductReviewSummary = {
  averageRating: number
  reviewCount: number
}

export function getProductReviewSummary(productId: string): ProductReviewSummary | null {
  const productReviews = reviews.filter((review) => review.productId === productId)
  if (!productReviews.length) return null

  return {
    averageRating: productReviews.reduce((sum, review) => sum + review.rating, 0) / productReviews.length,
    reviewCount: productReviews.length,
  }
}
