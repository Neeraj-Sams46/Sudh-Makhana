export const BRAND: {
  name: string
  tagline: string
  whatsappNumber: string
  phone: string
  email: string
  address: string
  siteUrl: string
  instagramUrl: string
  facebookUrl: string
} = {
  name: 'Sudh Makhana',
  tagline: 'A mindful little crunch',
  whatsappNumber: '+91 7980114950',
  phone: '+91 7980114950',
  email: 'neerajsams46@gmail.com',
  address: '',
  siteUrl: '',
  instagramUrl: '',
  facebookUrl: '',
}

export const CONTACT_LINKS = {
  email: `mailto:${BRAND.email}`,
  phone: `tel:${BRAND.phone.replace(/[^\d+]/g, '')}`,
  whatsapp: `https://wa.me/${BRAND.whatsappNumber.replace(/\D/g, '')}`,
} as const

export const BRAND_PROFILE = {
  introduction: 'A storefront for exploring the makhana products listed in our catalog.',
  story: 'This website brings product browsing, weight-specific pricing, a shared cart, and WhatsApp order preparation together in one place.',
  mission: 'Make it straightforward to compare available flavors, pack sizes, and prices before placing an order.',
  vision: 'Offer a clear and convenient online experience for choosing makhana.',
  values: ['Clarity in product and price information', 'Choice across available flavors and pack sizes', 'Careful, respectful customer communication'],
  qualityApproach: 'Ingredients, nutrition, allergen, and storage information are shown only when the business has supplied those details. Please check the product packaging for the latest product-specific information.',
  packagingApproach: 'Packaging materials and specifications are not configured here. Refer to the product packaging for its current details.',
} as const

export const DELIVERY = {
  fee: 60,
  freeAbove: 999,
} as const

export const COUPONS = [
  { code: 'FIRST10', discountPercent: 10, minimumSubtotal: 499, label: '10% off orders above ₹499' },
] as const

export const BUSINESS_POLICIES = {
  shipping: {
    preparationTime: '',
    estimatedDelivery: '',
    serviceArea: '',
    delayHandling: '',
    addressChanges: '',
    damagedParcelReporting: '',
  },
  returns: {
    eligibleConditions: '',
    reportingProcedure: '',
    cancellationConditions: '',
    refundMethod: '',
    refundTimeline: '',
    nonReturnableProducts: '',
  },
} as const

export const WEIGHTS = ['500g', '1kg', '2kg', '3kg', '4kg', '5kg'] as const
export type Weight = (typeof WEIGHTS)[number]
