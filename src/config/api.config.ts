export type ApiMode = 'MOCK' | 'SERVER'
export type ApiEndpoint = string | null

export type ApiEndpointMap = {
  auth: { currentUser: ApiEndpoint; signIn: ApiEndpoint; signOut: ApiEndpoint; register: ApiEndpoint; forgotPassword: ApiEndpoint }
  products: { list: ApiEndpoint; byId: ApiEndpoint; search: ApiEndpoint }
  categories: { list: ApiEndpoint }
  cart: { get: ApiEndpoint; replace: ApiEndpoint }
  wishlist: { get: ApiEndpoint; replace: ApiEndpoint }
  orders: { list: ApiEndpoint; byId: ApiEndpoint; create: ApiEndpoint }
  checkout: { quote: ApiEndpoint; prepare: ApiEndpoint }
  reviews: { list: ApiEndpoint; byProduct: ApiEndpoint; featured: ApiEndpoint; create: ApiEndpoint }
  coupons: { list: ApiEndpoint; validate: ApiEndpoint }
  offers: { list: ApiEndpoint }
  profile: { get: ApiEndpoint; update: ApiEndpoint }
  search: { suggestions: ApiEndpoint; filters: ApiEndpoint }
  recentlyViewed: { get: ApiEndpoint; replace: ApiEndpoint }
  content: { home: ApiEndpoint; pages: ApiEndpoint }
  newsletter: { subscribe: ApiEndpoint }
  contact: { submit: ApiEndpoint }
  delivery: { checkServiceability: ApiEndpoint }
}

export type ApiModule = keyof ApiEndpointMap
export type ApiOperation<Module extends ApiModule> = keyof ApiEndpointMap[Module]

export const API_CONFIG: {
  MODE: ApiMode
  SERVER_BASE_URL: string
  MOCK_BASE_URL: string
  ENDPOINTS: ApiEndpointMap
} = {
  MODE: 'MOCK',
  SERVER_BASE_URL: '',
  MOCK_BASE_URL: '',
  ENDPOINTS: {
    auth: { currentUser: null, signIn: null, signOut: null, register: null, forgotPassword: null },
    products: { list: null, byId: null, search: null },
    categories: { list: null },
    cart: { get: null, replace: null },
    wishlist: { get: null, replace: null },
    orders: { list: null, byId: null, create: null },
    checkout: { quote: null, prepare: null },
    reviews: { list: null, byProduct: null, featured: null, create: null },
    coupons: { list: null, validate: null },
    offers: { list: null },
    profile: { get: null, update: null },
    search: { suggestions: null, filters: null },
    recentlyViewed: { get: null, replace: null },
    content: { home: null, pages: null },
    newsletter: { subscribe: null },
    contact: { submit: null },
    delivery: { checkServiceability: null },
  },
}
