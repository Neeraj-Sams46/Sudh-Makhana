import { products } from './products'

export type HeroSlide = {
  eyebrow: string
  title: string
  highlight: string
  description: string
  image: string
  imageAlt: string
  imagePosition?: string
  mobileImagePosition?: string
  category?: string
  secondaryLabel?: string
  secondaryPath?: string
}

function productImage(id: string): string {
  const product = products.find((entry) => entry.id === id)
  if (!product) throw new Error(`Hero slide references missing product: ${id}`)
  return product.image
}

export const HERO_SLIDES: HeroSlide[] = [
  {
    eyebrow: 'A thoughtful little gift',
    title: 'A makhana',
    highlight: 'moment, wrapped.',
    description: 'Browse the full Sudh Makhana collection and choose a flavor to make your own.',
    image: '/hero-premium-packaging.svg',
    imageAlt: 'Sudh Makhana premium pouch on a dark forest green and gold banner.',
    imagePosition: 'center center',
    mobileImagePosition: 'center center',
    secondaryLabel: 'Explore the range',
    secondaryPath: '/shop',
  },
  {
    eyebrow: 'A classic, considered',
    title: 'Simply salted.',
    highlight: 'Simply lovely.',
    description: 'A familiar classic from the current product collection.',
    image: productImage('classic'),
    imageAlt: 'Himalayan Pink Salt makhana product image.',
    imagePosition: '55% 52%',
    mobileImagePosition: '62% center',
    category: 'Classic',
  },
  {
    eyebrow: 'A brighter little bite',
    title: 'A little',
    highlight: 'peri peri.',
    description: 'Explore Peri Peri Pop and see its available pack weights and prices.',
    image: productImage('peri-peri'),
    imageAlt: 'Peri Peri Pop makhana product image.',
    imagePosition: 'center center',
    mobileImagePosition: 'center center',
    category: 'Peri Peri',
  },
  {
    eyebrow: 'Warm notes, easy moments',
    title: 'Meet the',
    highlight: 'masala crunch.',
    description: 'Find Garden Masala with weight-specific pricing from the catalog.',
    image: productImage('masala'),
    imageAlt: 'Garden Masala makhana product image.',
    imagePosition: '56% center',
    mobileImagePosition: '62% center',
    category: 'Masala',
  },
  {
    eyebrow: 'A cozy favorite',
    title: 'Cheese,',
    highlight: 'made for crunch.',
    description: 'Discover Cheddar Cloud and its current catalog details.',
    image: productImage('cheese'),
    imageAlt: 'Cheddar Cloud makhana product image.',
    imagePosition: 'center center',
    mobileImagePosition: 'center center',
    category: 'Cheese',
  },
  {
    eyebrow: 'A new kind of everyday crunch',
    title: 'The goodness of',
    highlight: 'makhana.',
    description: 'Explore the Sudh Makhana collection, with configured flavors and weight-specific prices.',
    image: '/hero-roasted-makhana.svg',
    imageAlt: 'Illustration of roasted makhana served in a bowl.',
    imagePosition: 'center center',
    mobileImagePosition: 'center center',
    secondaryLabel: 'Our story',
    secondaryPath: '/about',
  },
]
