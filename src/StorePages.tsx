import { useState, type FormEvent, type ReactNode } from 'react'
import { ArrowRight, Check, ChevronRight, Heart, MessageCircle, Minus, Plus, ShieldCheck, ShoppingBag, Star } from 'lucide-react'
import { BRAND, CONTACT_LINKS, DELIVERY, WEIGHTS, type Weight } from './config'
import { ProductCard } from './ProductCard'
import { getProductReviewSummary, type Product } from './products'
import type { CartLine, Customer, CustomerField, CustomerFieldErrors, PaymentMethod, PreparedOrder } from './storeTypes'
import type { Navigate } from './ContentPages'
import { useStoreData } from './api/storeData'

const money = (amount: number) => `₹${amount.toLocaleString('en-IN')}`

function PageShell({ eyebrow, title, lead, children, className = '' }: { eyebrow: string; title: ReactNode; lead: string; children: ReactNode; className?: string }) {
  return <div className={`store-page ${className}`.trim()}><header className="store-page-heading"><p className="eyebrow">{eyebrow}</p><h1>{title}</h1>{lead && <p>{lead}</p>}</header>{children}</div>
}

export type CartPageProps = {
  cart: CartLine[]
  cartCount: number
  subtotal: number
  delivery: number
  discount: number
  appliedCoupon: string
  total: number
  couponInput: string
  couponMessage: string
  onCouponInputChange: (value: string) => void
  onApplyCoupon: () => void
  onUpdateQuantity: (productId: string, weight: Weight, change: number) => void
  onChangeWeight: (productId: string, oldWeight: Weight, newWeight: Weight) => void
  onCheckout: () => void
  onNavigate: Navigate
}

export function CartPage(props: CartPageProps) {
  const { products, reviews } = useStoreData()
  const { cart, cartCount, subtotal, delivery, discount, appliedCoupon, total, couponInput, couponMessage, onCouponInputChange, onApplyCoupon, onUpdateQuantity, onChangeWeight, onCheckout, onNavigate } = props
  return <PageShell className="cart-page" eyebrow="Your shared shopping bag" title="Your Cart" lead={`${cartCount} ${cartCount === 1 ? 'item' : 'items'} from across the store`}>
    {!cart.length ? <div className="page-empty-state"><span className="empty-cart-icon"><ShoppingBag /></span><h2>Your cart is empty</h2><p>Add a product from any collection; the same cart is used throughout the store.</p><button className="button button-green" onClick={() => onNavigate('/shop')}>Shop Now <ArrowRight size={16} /></button></div> : <div className="cart-page-layout">
      <div className="cart-page-main">
        <div className="cart-page-toolbar"><h2>{cartCount} {cartCount === 1 ? 'item' : 'items'} in your bag</h2><button className="text-link" onClick={() => onNavigate('/shop')}>Continue shopping <ArrowRight size={15} /></button></div>
        <section className="cart-page-lines" aria-label="Items in your cart">{cart.map((line) => {
        const product = products.find((entry) => entry.id === line.productId)
        if (!product) return <p className="form-error" key={`${line.productId}-${line.weight}`}>A saved item is no longer available. Remove it before checkout.</p>
        const review = getProductReviewSummary(product.id, reviews)
        const price = product.prices[line.weight]
        const compareAt = product.compareAt?.[line.weight]
        const validCompareAt = typeof compareAt === 'number' && Number.isFinite(compareAt) && compareAt > price ? compareAt : null
        const savings = validCompareAt ? validCompareAt - price : 0
        const discountPercent = validCompareAt ? Math.round((savings / validCompareAt) * 100) : 0
        return <article className="cart-page-line" key={`${line.productId}-${line.weight}`}>
          <img src={product.image} alt={product.name} />
          <div className="cart-page-line-copy"><p className="product-category">{product.category} makhana</p><h2>{product.name}</h2>
            <div className="product-review-summary cart-product-review">
              {review
                ? <span className="product-rating" aria-label={`${review.averageRating.toFixed(1)} out of 5 from ${review.reviewCount} reviews`}><Star size={13} fill="currentColor" /><b>{review.averageRating.toFixed(1)}</b><span>({review.reviewCount} {review.reviewCount === 1 ? 'review' : 'reviews'})</span></span>
                : <span className="product-no-reviews">No reviews yet</span>}
            </div>
            <div className="cart-line-price"><span>{money(price)} each</span>{validCompareAt && <><span className="mrp-label">MRP <del>{money(validCompareAt)}</del></span><span className="product-savings">{discountPercent}% off · Save {money(savings)}</span></>}</div>
            <div className="cart-page-purchase-controls">
              <label>Weight <select value={line.weight} onChange={(event) => onChangeWeight(line.productId, line.weight, event.target.value as Weight)}>{WEIGHTS.map((weight) => <option key={weight} value={weight}>{weight}</option>)}</select></label>
              <div className="quantity-control" aria-label={`Quantity for ${product.name}`}>
                <button type="button" aria-label={`Decrease ${product.name} quantity`} disabled={line.quantity <= 1} onClick={() => onUpdateQuantity(line.productId, line.weight, -1)}><Minus size={15} /></button>
                <span aria-live="polite">{line.quantity}</span>
                <button type="button" aria-label={`Increase ${product.name} quantity`} onClick={() => onUpdateQuantity(line.productId, line.weight, 1)}><Plus size={15} /></button>
              </div>
            </div>
          </div>
          <div className="cart-page-line-total">
            <b>{money(product.prices[line.weight] * line.quantity)}</b>
            <button type="button" aria-label={`Remove ${product.name} from cart`} onClick={() => {
              if (window.confirm(`Remove ${product.name} (${line.weight}) from your cart?`)) {
                onUpdateQuantity(line.productId, line.weight, -line.quantity)
              }
            }}>Remove</button>
          </div>
        </article>
        })}</section>
      </div>
      <aside className="cart-page-summary"><h2>Order summary</h2><div><span>Subtotal</span><b>{money(subtotal)}</b></div><div><span>Delivery</span><b>{delivery ? money(delivery) : 'Free'}</b></div>{discount > 0 && <div><span>Discount ({appliedCoupon})</span><b>−{money(discount)}</b></div>}<div className="cart-page-grand-total"><span>Total</span><b>{money(total)}</b></div>
        <label className="cart-page-coupon">Coupon code<div><input value={couponInput} onChange={(event) => onCouponInputChange(event.target.value)} placeholder="Enter code" /><button onClick={onApplyCoupon}>Apply</button></div></label>
        {couponMessage && <p className={appliedCoupon ? 'coupon-success' : 'coupon-error'} role="status">{couponMessage}</p>}
        <div className="cart-shipping-progress">
          <div className="cart-shipping-track" role="progressbar" aria-label="Progress toward free delivery" aria-valuemin={0} aria-valuemax={DELIVERY.freeAbove} aria-valuenow={Math.min(subtotal, DELIVERY.freeAbove)}><span style={{ width: `${Math.min(100, subtotal / DELIVERY.freeAbove * 100)}%` }} /></div>
          <p>{subtotal >= DELIVERY.freeAbove ? 'You’ve unlocked free delivery.' : `Add ${money(DELIVERY.freeAbove - subtotal)} more for free delivery.`}</p>
        </div>
        <button className="button button-green" onClick={onCheckout}>Proceed to Checkout <ArrowRight size={16} /></button>
      </aside>
    </div>}
  </PageShell>
}

export type CheckoutPageProps = {
  cart: CartLine[]
  cartCount: number
  subtotal: number
  delivery: number
  discount: number
  total: number
  customer: Customer
  fieldErrors: CustomerFieldErrors
  formError: string
  paymentMethod: PaymentMethod
  isPreparing: boolean
  onSubmit: (event: FormEvent<HTMLFormElement>) => void
  onFieldChange: (field: CustomerField, value: string) => void
  onNavigate: Navigate
}

export function CheckoutPage({ cart, cartCount, subtotal, delivery, discount, total, customer, fieldErrors, formError, paymentMethod, isPreparing, onSubmit, onFieldChange, onNavigate }: CheckoutPageProps) {
  const { products } = useStoreData()
  if (!cart.length) return <PageShell className="checkout-page" eyebrow="Checkout" title="Your Cart Is Empty" lead="Add products before entering delivery details."><div className="page-empty-state"><ShoppingBag size={27} /><p>Your cart is empty.</p><button className="button button-green" onClick={() => onNavigate('/shop')}>Browse products <ArrowRight size={16} /></button></div></PageShell>
  const field = (name: Exclude<CustomerField, 'notes'>, label: string, inputProps: { type?: string; autoComplete?: string; inputMode?: 'tel' | 'numeric'; maxLength?: number; rows?: number; full?: boolean } = {}) => (
    <label className={`form-field ${inputProps.full ? 'full-field' : ''} ${fieldErrors[name] ? 'has-error' : ''}`}>{label} *{name === 'address'
      ? <textarea autoComplete={inputProps.autoComplete} rows={inputProps.rows ?? 2} value={customer.address} onChange={(event) => onFieldChange(name, event.target.value)} aria-invalid={Boolean(fieldErrors[name])} />
      : <input type={inputProps.type ?? 'text'} autoComplete={inputProps.autoComplete} inputMode={inputProps.inputMode} maxLength={inputProps.maxLength} value={customer[name]} onChange={(event) => onFieldChange(name, name === 'pin' ? event.target.value.replace(/\D/g, '') : event.target.value)} aria-invalid={Boolean(fieldErrors[name])} />}
      {fieldErrors[name] && <span className="field-error" role="alert">{fieldErrors[name]}</span>}
    </label>
  )
  return <PageShell className="checkout-page" eyebrow="One last step" title="Checkout" lead="Review the total and enter delivery details. The order message will be prepared for you to review in WhatsApp.">
    <div className="checkout-page-layout">
      <form className="checkout-form checkout-page-form" onSubmit={onSubmit} noValidate>
        {field('name', 'Full name', { autoComplete: 'name', full: true })}
        {field('mobile', 'Mobile number', { autoComplete: 'tel', inputMode: 'tel', full: true })}
        <label className={`form-field full-field ${fieldErrors.email ? 'has-error' : ''}`}>Email address (optional)<input type="email" autoComplete="email" value={customer.email} onChange={(event) => onFieldChange('email', event.target.value)} aria-invalid={Boolean(fieldErrors.email)} />{fieldErrors.email && <span className="field-error" role="alert">{fieldErrors.email}</span>}</label>
        {field('address', 'Complete delivery address', { autoComplete: 'street-address', rows: 3, full: true })}
        {field('city', 'City', { autoComplete: 'address-level2' })}
        {field('state', 'State', { autoComplete: 'address-level1' })}
        {field('pin', 'PIN code', { autoComplete: 'postal-code', inputMode: 'numeric', maxLength: 6, full: true })}
        <label className="form-field full-field">Order notes (optional)<textarea rows={2} value={customer.notes} onChange={(event) => onFieldChange('notes', event.target.value)} /></label>
        <fieldset className="payment-method full-field"><legend>Payment method</legend><label><input type="radio" name="checkout-payment" checked={paymentMethod === 'Cash on Delivery'} readOnly /><span><b>Cash on Delivery</b><small>No online payment is collected by this website.</small></span></label></fieldset>
        {formError && <p className="form-error full-field" role="alert">{formError}</p>}
        <button className="button button-green full-field" type="submit" disabled={isPreparing}><MessageCircle size={17} />{isPreparing ? 'Preparing your order…' : 'Prepare order on WhatsApp'}</button>
        <p className="whatsapp-disclaimer full-field"><ShieldCheck size={14} /> WhatsApp destination: <a href={CONTACT_LINKS.whatsapp}>{BRAND.whatsappNumber}</a>. Preparing a message does not submit or confirm an order. You must manually send it; the business must then review and confirm.</p>
      </form>
      <aside className="checkout-page-summary"><h2>Order summary</h2>{cart.map((line) => {
        const product = products.find((entry) => entry.id === line.productId)
        return product ? <p key={`${line.productId}-${line.weight}`}><span>{product.name} · {line.weight} × {line.quantity}</span><b>{money(product.prices[line.weight] * line.quantity)}</b></p> : null
      })}<div><span>Items</span><b>{cartCount}</b></div><div><span>Subtotal</span><b>{money(subtotal)}</b></div><div><span>Delivery</span><b>{delivery ? money(delivery) : 'Free'}</b></div>{discount > 0 && <div><span>Discount</span><b>−{money(discount)}</b></div>}<div className="cart-page-grand-total"><span>Total</span><b>{money(total)}</b></div><button className="text-link" onClick={() => onNavigate('/cart')}>Edit cart <ChevronRight size={15} /></button></aside>
    </div>
  </PageShell>
}

export function OrderInstructionsPage({ order, onNavigate, onOpenWhatsApp }: { order: PreparedOrder | null; onNavigate: Navigate; onOpenWhatsApp: (order: PreparedOrder) => void }) {
  return <PageShell eyebrow="Order instructions" title={order ? 'Order Prepared' : 'No Prepared Order Found'} lead={order ? 'Your order details are saved in this browser. Follow the next step to submit your request.' : 'Prepared orders are stored in the browser used to create them.'}>
    {order ? <section className="order-instructions-card">
      <span className="prepared-order-icon"><Check size={24} /></span><p className="prepared-order-label">Order ID</p><h2 className="prepared-order-id">{order.orderId}</h2><p className="prepared-order-total">{money(order.total)} · {order.items.reduce((sum, item) => sum + item.quantity, 0)} items</p>
      <div className="prepared-order-summary">{order.items.map((item) => <div key={`${item.productId}-${item.weight}`}><span>{item.productName} · {item.weight} × {item.quantity}</span><b>{money(item.lineTotal)}</b></div>)}<div><span>Subtotal</span><b>{money(order.subtotal)}</b></div><div><span>Delivery</span><b>{order.delivery ? money(order.delivery) : 'Free'}</b></div><div><span>Discount</span><b>−{money(order.discount)}</b></div><div className="prepared-summary-total"><span>Total</span><b>{money(order.total)}</b></div><div><span>Payment method</span><b>{order.paymentMethod}</b></div></div>
      <div className="submission-notice"><MessageCircle size={18} /><p><b>This order is prepared, not submitted or confirmed.</b><br />Review the message in WhatsApp and manually tap Send. The business must verify and confirm the order. The website cannot tell whether you sent the message.</p></div>
      <p className="order-whatsapp-destination">WhatsApp destination: <a href={CONTACT_LINKS.whatsapp}>{BRAND.whatsappNumber}</a></p>
      {BRAND.whatsappNumber
        ? <button className="button button-green prepared-whatsapp-button" onClick={() => onOpenWhatsApp(order)}><MessageCircle size={17} /> Open WhatsApp to send</button>
        : <p className="not-configured">WhatsApp ordering is unavailable until the business number is configured.</p>}
      <p className="prepared-order-footnote"><ShieldCheck size={14} /> The details are saved only in this browser. Do not treat this page or Order ID as confirmation.</p>
    </section> : <div className="page-empty-state"><p>No locally saved prepared order is available in this browser.</p><button className="button button-green" onClick={() => onNavigate('/shop')}>Browse products <ArrowRight size={16} /></button></div>}
  </PageShell>
}

export function WishlistPage({ wishlist, onAdd, onBuyAt, onToggle, onOpenDetails, onNavigate }: { wishlist: string[]; onAdd: (product: Product, weight: Weight) => void; onBuyAt: (product: Product, weight: Weight) => void; onToggle: (productId: string) => void; onOpenDetails: (productId: string) => void; onNavigate: Navigate }) {
  const { products } = useStoreData()
  const [selectedWeights, setSelectedWeights] = useState<Record<string, Weight>>({})
  const savedProducts = wishlist.map((id) => products.find((product) => product.id === id)).filter((product): product is Product => Boolean(product))
  return <PageShell eyebrow="Saved for later" title={<><span className="wishlist-title-icon" aria-hidden="true"><Heart size={20} fill="currentColor" /></span>Your Wishlist</>} lead={`${savedProducts.length} ${savedProducts.length === 1 ? 'product' : 'products'} saved · Your wishlist is stored in this browser.`} className="wishlist-page">
    {!savedProducts.length ? <div className="page-empty-state"><Heart size={27} /><h2>Your wishlist is empty</h2><p>Save products using the heart button on a product card.</p><button className="button button-green" onClick={() => onNavigate('/shop')}>Continue Shopping <ArrowRight size={16} /></button></div> : <div className="product-grid wishlist-grid">{savedProducts.map((product) => <ProductCard key={product.id} product={product} selectedWeight={selectedWeights[product.id] ?? '500g'} wishlisted onWeightChange={(productId, weight) => setSelectedWeights((current) => ({ ...current, [productId]: weight }))} onAdd={onAdd} onBuyAt={onBuyAt} onToggleWishlist={onToggle} onOpenDetails={onOpenDetails} wishlistCard />)}</div>}
  </PageShell>
}
