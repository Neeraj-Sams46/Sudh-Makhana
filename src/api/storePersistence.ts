import { WEIGHTS, type Weight } from '../config'
import { products } from '../products'
import { getSynchronousModeValue, runApiOperation } from './apiClient'
import type { CartLine, Customer, PreparedOrder } from '../storeTypes'

const CART_STORAGE_KEY = 'house-of-makhana-cart'
const WISHLIST_STORAGE_KEY = 'house-of-makhana-wishlist'
const ORDER_COUNTER_KEY = 'house-of-makhana-order-counter'
const PREPARED_ORDERS_KEY = 'house-of-makhana-prepared-orders'
const RECENTLY_VIEWED_STORAGE_KEY = 'sudh-makhana-recently-viewed'

function isRecord(value: unknown): value is Record<string, unknown> {
  return value !== null && typeof value === 'object' && !Array.isArray(value)
}

export function isCartLine(value: unknown): value is CartLine {
  return isRecord(value) &&
    typeof value.productId === 'string' &&
    products.some((product) => product.id === value.productId) &&
    typeof value.weight === 'string' &&
    WEIGHTS.includes(value.weight as Weight) &&
    typeof value.quantity === 'number' &&
    Number.isInteger(value.quantity) &&
    value.quantity > 0
}

export function isWishlistProductId(value: unknown): value is string {
  return typeof value === 'string' && products.some((product) => product.id === value)
}

function readLocalCart(): CartLine[] {
  try {
    const raw = localStorage.getItem(CART_STORAGE_KEY)
    if (!raw) return []
    const value: unknown = JSON.parse(raw)
    if (!Array.isArray(value)) return []
    return value.filter(isCartLine).reduce<CartLine[]>((lines, line) => {
      const existing = lines.find((entry) => entry.productId === line.productId && entry.weight === line.weight)
      if (!existing) return [...lines, line]
      return lines.map((entry) => entry === existing ? { ...entry, quantity: entry.quantity + line.quantity } : entry)
    }, [])
  } catch {
    return []
  }
}

function readLocalWishlist(): string[] {
  try {
    const raw = localStorage.getItem(WISHLIST_STORAGE_KEY)
    if (!raw) return []
    const value: unknown = JSON.parse(raw)
    return Array.isArray(value)
      ? [...new Set(value.filter((id): id is string => typeof id === 'string' && products.some((product) => product.id === id)))]
      : []
  } catch {
    return []
  }
}

function readLocalRecentlyViewed(): string[] {
  try {
    const raw = localStorage.getItem(RECENTLY_VIEWED_STORAGE_KEY)
    if (!raw) return []
    const value: unknown = JSON.parse(raw)
    return Array.isArray(value)
      ? [...new Set(value.filter((id): id is string => typeof id === 'string' && products.some((product) => product.id === id)))]
      : []
  } catch {
    return []
  }
}

export function isPreparedOrder(value: unknown): value is PreparedOrder {
  if (!isRecord(value)) return false
  const customer = value.customer
  if (typeof value.orderId !== 'string' || !/^MKH-\d{8}-\d{4}$/.test(value.orderId) ||
    typeof value.createdAt !== 'string' || typeof value.total !== 'number' || typeof value.subtotal !== 'number' ||
    typeof value.delivery !== 'number' || typeof value.discount !== 'number' || typeof value.couponCode !== 'string' ||
    value.paymentMethod !== 'Cash on Delivery' || !isRecord(customer) || !Array.isArray(value.items)) return false
  const customerFields: (keyof Customer)[] = ['name', 'mobile', 'email', 'address', 'city', 'state', 'pin', 'notes']
  if (!customerFields.every((field) => typeof customer[field] === 'string')) return false
  return value.items.every((item) => isRecord(item) &&
    typeof item.productId === 'string' &&
    typeof item.productName === 'string' &&
    typeof item.weight === 'string' &&
    WEIGHTS.includes(item.weight as Weight) &&
    typeof item.quantity === 'number' && Number.isInteger(item.quantity) && item.quantity > 0 &&
    typeof item.unitPrice === 'number' && typeof item.lineTotal === 'number')
}

function readLocalOrders(): PreparedOrder[] {
  try {
    const raw = localStorage.getItem(PREPARED_ORDERS_KEY)
    if (!raw) return []
    const saved: unknown = JSON.parse(raw)
    return Array.isArray(saved) ? saved.filter(isPreparedOrder) : []
  } catch {
    return []
  }
}

function writeLocalCart(cart: CartLine[]): void {
  localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(cart))
}

function writeLocalWishlist(wishlist: string[]): void {
  localStorage.setItem(WISHLIST_STORAGE_KEY, JSON.stringify(wishlist))
}

function writeLocalRecentlyViewed(productIds: string[]): void {
  localStorage.setItem(RECENTLY_VIEWED_STORAGE_KEY, JSON.stringify(productIds))
}

export const getInitialCart = () => getSynchronousModeValue(readLocalCart, [])
export const getInitialWishlist = () => getSynchronousModeValue(readLocalWishlist, [])
export const getInitialPreparedOrder = () => getSynchronousModeValue(() => [...readLocalOrders()].reverse()[0] ?? null, null)
export const getInitialRecentlyViewed = () => getSynchronousModeValue(readLocalRecentlyViewed, [])

export const loadCart = () => runApiOperation('cart', 'get', readLocalCart)
export const loadWishlist = () => runApiOperation('wishlist', 'get', readLocalWishlist)
export const loadRecentlyViewed = () => runApiOperation('recentlyViewed', 'get', readLocalRecentlyViewed)
export const loadLatestPreparedOrder = () =>
  runApiOperation('orders', 'list', readLocalOrders).then((orders) => [...orders].reverse()[0] ?? null)

export const saveCart = (cart: CartLine[]) =>
  runApiOperation('cart', 'replace', () => writeLocalCart(cart), { method: 'PUT', body: cart })

export const saveWishlist = (wishlist: string[]) =>
  runApiOperation('wishlist', 'replace', () => writeLocalWishlist(wishlist), { method: 'PUT', body: wishlist })

export const saveRecentlyViewed = (productIds: string[]) =>
  runApiOperation('recentlyViewed', 'replace', () => writeLocalRecentlyViewed(productIds), { method: 'PUT', body: productIds })

export function getLocalStorageValidationWarning(): string {
  return getSynchronousModeValue(() => {
    try {
      const cartValue = localStorage.getItem(CART_STORAGE_KEY)
      const wishlistValue = localStorage.getItem(WISHLIST_STORAGE_KEY)
      const ordersValue = localStorage.getItem(PREPARED_ORDERS_KEY)
      if (cartValue) {
        const saved: unknown = JSON.parse(cartValue)
        if (!Array.isArray(saved) || saved.some((entry) => !isCartLine(entry))) return 'Some saved cart data was invalid and could not be restored.'
      }
      if (wishlistValue) {
        const saved: unknown = JSON.parse(wishlistValue)
        if (!Array.isArray(saved) || saved.some((entry) => !isWishlistProductId(entry))) return 'Some saved wishlist data was invalid and could not be restored.'
      }
      if (ordersValue) {
        const saved: unknown = JSON.parse(ordersValue)
        if (!Array.isArray(saved) || saved.some((entry) => !isPreparedOrder(entry))) return 'Some saved order data was invalid and cannot be shown.'
      }
      return ''
    } catch {
      return 'Browser storage is unavailable or contains unreadable data. Cart and wishlist changes may not persist.'
    }
  }, '')
}

function persistLocalOrder(orderDetails: Omit<PreparedOrder, 'orderId' | 'createdAt'>): PreparedOrder {
  const now = new Date()
  const dateKey = `${now.getFullYear()}${String(now.getMonth() + 1).padStart(2, '0')}${String(now.getDate()).padStart(2, '0')}`
  const counterValue: unknown = JSON.parse(localStorage.getItem(ORDER_COUNTER_KEY) ?? '{}')
  const ordersValue: unknown = JSON.parse(localStorage.getItem(PREPARED_ORDERS_KEY) ?? '[]')

  if (!isRecord(counterValue) || !Array.isArray(ordersValue)) {
    throw new Error('Saved order data is invalid. Please keep this browser storage intact and try again.')
  }

  const previousCount = counterValue[dateKey] ?? 0
  if (typeof previousCount !== 'number' || !Number.isInteger(previousCount) || previousCount < 0) {
    throw new Error('The saved order counter is invalid. Please keep this browser storage intact and try again.')
  }

  let sequence = previousCount
  let orderId = ''
  do {
    sequence += 1
    if (sequence > 9999) {
      throw new Error('Today’s order ID limit has been reached. Please try again tomorrow.')
    }
    orderId = `MKH-${dateKey}-${String(sequence).padStart(4, '0')}`
  } while (ordersValue.some((savedOrder) =>
    savedOrder !== null &&
    typeof savedOrder === 'object' &&
    'orderId' in savedOrder &&
    savedOrder.orderId === orderId,
  ))

  const order: PreparedOrder = { ...orderDetails, orderId, createdAt: now.toISOString() }
  localStorage.setItem(ORDER_COUNTER_KEY, JSON.stringify({ ...counterValue, [dateKey]: sequence }))
  localStorage.setItem(PREPARED_ORDERS_KEY, JSON.stringify([...ordersValue, order]))
  return order
}

export async function createPreparedOrder(orderDetails: Omit<PreparedOrder, 'orderId' | 'createdAt'>): Promise<PreparedOrder> {
  const create = () => navigator.locks
    ? navigator.locks.request('house-of-makhana-order-counter', () => persistLocalOrder(orderDetails))
    : Promise.resolve(persistLocalOrder(orderDetails))
  return runApiOperation('checkout', 'prepare', create, { method: 'POST', body: orderDetails })
}
