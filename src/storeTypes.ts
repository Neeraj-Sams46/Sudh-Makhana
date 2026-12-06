import type { Weight } from './config'

export type CartLine = { productId: string; weight: Weight; quantity: number }
export type Customer = { name: string; mobile: string; email: string; address: string; city: string; state: string; pin: string; notes: string }
export type CustomerField = keyof Customer
export type CustomerFieldErrors = Partial<Record<Exclude<CustomerField, 'notes'>, string>>
export type PaymentMethod = 'Cash on Delivery'
export type PreparedOrderItem = {
  productId: string
  productName: string
  weight: Weight
  quantity: number
  unitPrice: number
  lineTotal: number
}
export type PreparedOrder = {
  orderId: string
  createdAt: string
  customer: Customer
  items: PreparedOrderItem[]
  subtotal: number
  delivery: number
  discount: number
  couponCode: string
  paymentMethod: PaymentMethod
  total: number
}
