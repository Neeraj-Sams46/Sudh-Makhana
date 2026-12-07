import { useEffect, useRef, useState, type FormEvent } from 'react'
import {
  Award, ArrowRight, ArrowUp, ArrowUpRight, Check, Flame, Heart, Leaf, Mail, Menu, Minus, Phone, Plus, Search, ShieldCheck, ShoppingBag,
  Sparkles, Star, Truck, X, MessageCircle, Instagram, Facebook, type LucideIcon,
} from 'lucide-react'
import { BRAND, BRAND_PROFILE, CONTACT_LINKS, COUPONS, DELIVERY, WEIGHTS, type Weight } from './config'
import { ProductCard } from './ProductCard'
import {
  bestSellerProducts, featuredProducts, newArrivalProducts, products,
  trendingProducts, type Product,
} from './products'
import { getProductById } from './productService'
import { HeroCarousel } from './HeroCarousel'
import { ReviewCarousel } from './ReviewCarousel'
import { DEMO_REVIEWS } from './demoReviews'
import { HERO_SLIDES } from './heroSlides'
import { CategoryNavDropdown } from './CategoryNavDropdown'
import { AllProductsPage, ProductDetailsPage } from './ShopPages'
import { SearchBar } from './SearchBar'
import {
  AboutPage, AccessibilityPage, ContactPage, FaqPage, NotFoundPage, PolicyPage, ReviewsPage,
  SitemapPage, TrackOrderPage, type Navigate,
} from './ContentPages'
import { CartPage, CheckoutPage, OrderInstructionsPage, WishlistPage } from './StorePages'
import type { CartLine, Customer, CustomerField, CustomerFieldErrors, PaymentMethod, PreparedOrder } from './storeTypes'
import { ToastNotification, type ToastKind, type ToastMessage } from './ToastNotification'

const emptyCustomer: Customer = { name: '', mobile: '', email: '', address: '', city: '', state: '', pin: '', notes: '' }
const money = (amount: number) => `₹${amount.toLocaleString('en-IN')}`
const CART_STORAGE_KEY = 'house-of-makhana-cart'
const WISHLIST_STORAGE_KEY = 'house-of-makhana-wishlist'
const ORDER_COUNTER_KEY = 'house-of-makhana-order-counter'
const PREPARED_ORDERS_KEY = 'house-of-makhana-prepared-orders'

function isRecord(value: unknown): value is Record<string, unknown> {
  return value !== null && typeof value === 'object' && !Array.isArray(value)
}

function isCartLine(value: unknown): value is CartLine {
  return isRecord(value) &&
    typeof value.productId === 'string' &&
    products.some((product) => product.id === value.productId) &&
    typeof value.weight === 'string' &&
    WEIGHTS.includes(value.weight as Weight) &&
    typeof value.quantity === 'number' &&
    Number.isInteger(value.quantity) &&
    value.quantity > 0
}

function loadCart(): CartLine[] {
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

function loadWishlist(): string[] {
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

function isPreparedOrder(value: unknown): value is PreparedOrder {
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

function loadLatestPreparedOrder(): PreparedOrder | null {
  try {
    const raw = localStorage.getItem(PREPARED_ORDERS_KEY)
    if (!raw) return null
    const saved: unknown = JSON.parse(raw)
    return Array.isArray(saved) ? [...saved].reverse().find(isPreparedOrder) ?? null : null
  } catch {
    return null
  }
}

function persistPreparedOrder(orderDetails: Omit<PreparedOrder, 'orderId' | 'createdAt'>): PreparedOrder {
  const now = new Date()
  const dateKey = `${now.getFullYear()}${String(now.getMonth() + 1).padStart(2, '0')}${String(now.getDate()).padStart(2, '0')}`
  const counterValue: unknown = JSON.parse(localStorage.getItem(ORDER_COUNTER_KEY) ?? '{}')
  const ordersValue: unknown = JSON.parse(localStorage.getItem(PREPARED_ORDERS_KEY) ?? '[]')

  if (!counterValue || typeof counterValue !== 'object' || Array.isArray(counterValue) || !Array.isArray(ordersValue)) {
    throw new Error('Saved order data is invalid. Please keep this browser storage intact and try again.')
  }

  const counters = counterValue as Record<string, unknown>
  const previousCount = counters[dateKey] ?? 0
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
  localStorage.setItem(ORDER_COUNTER_KEY, JSON.stringify({ ...counters, [dateKey]: sequence }))
  localStorage.setItem(PREPARED_ORDERS_KEY, JSON.stringify([...ordersValue, order]))
  return order
}

function savePreparedOrder(orderDetails: Omit<PreparedOrder, 'orderId' | 'createdAt'>): Promise<PreparedOrder> {
  if (navigator.locks) {
    return navigator.locks.request('house-of-makhana-order-counter', () => persistPreparedOrder(orderDetails))
  }
  return Promise.resolve(persistPreparedOrder(orderDetails))
}

function getWhatsAppOrderUrl(order: PreparedOrder): string {
  const itemLines = order.items.map((item) =>
    `${item.productName} - ${item.weight} x ${item.quantity}\nPrice: ${money(item.unitPrice)} each (${money(item.lineTotal)} total)`,
  ).join('\n\n')
  const message = [
    'Hello! I want to place an order.',
    `Order ID: ${order.orderId}`,
    '',
    'Customer Details:',
    `Name: ${order.customer.name}`,
    `Mobile: ${order.customer.mobile}`,
    order.customer.email ? `Email: ${order.customer.email}` : '',
    `Address: ${order.customer.address}`,
    `City: ${order.customer.city}`,
    `State: ${order.customer.state}`,
    `PIN Code: ${order.customer.pin}`,
    '',
    'Order Items:',
    itemLines,
    '',
    `Subtotal: ${money(order.subtotal)}`,
    `Delivery: ${money(order.delivery)}`,
    `Discount: ${money(order.discount)}`,
    '',
    `TOTAL: ${money(order.total)}`,
    `Payment Method: ${order.paymentMethod}`,
    order.couponCode ? `Coupon: ${order.couponCode}` : '',
    order.customer.notes.trim() ? `\nOrder Notes: ${order.customer.notes.trim()}` : '',
    '',
    'Please confirm my order.',
  ].filter(Boolean).join('\n')
  return `${CONTACT_LINKS.whatsapp}?text=${encodeURIComponent(message)}`
}

type ProductCollectionProps = {
  id: string
  icon: LucideIcon
  eyebrow: string
  heading: string
  highlight: string
  description: string
  collection: Product[]
  search: string
  selectedWeights: Record<string, Weight>
  wishlist: string[]
  onWeightChange: (productId: string, weight: Weight) => void
  onAdd: (product: Product, weight: Weight) => void
  onBuyAt: (product: Product, weight: Weight) => void
  onToggleWishlist: (productId: string) => void
  onOpenDetails: (productId: string) => void
}

function ProductCollection({
  id, icon: SectionIcon, eyebrow, heading, highlight, description, collection, search,
  selectedWeights, wishlist, onWeightChange, onAdd, onBuyAt, onToggleWishlist, onOpenDetails,
}: ProductCollectionProps) {
  const visibleProducts = collection.filter((product) =>
    `${product.name} ${product.category} ${product.flavor} ${product.description}`.toLowerCase().includes(search.toLowerCase()),
  )

  return (
    <section className="products-section section-pad" id={id}>
      <div className="section-heading-row">
        <div className="section-heading">
          <p className="eyebrow">{eyebrow}</p>
          <div className="product-section-title">
            <span className="product-section-icon" aria-hidden="true"><SectionIcon size={18} strokeWidth={1.8} /></span>
            <h2>{heading} <em>{highlight}</em></h2>
          </div>
          <p>{description}</p>
        </div>
        <a href="#shop-by-category" className="text-link desktop-link">Browse flavors <ArrowRight size={16} /></a>
      </div>
      {visibleProducts.length === 0
        ? <div className="no-results"><Search size={24} /><p>No flavors found here. Choose another category or search term.</p></div>
        : <div className="product-grid homepage-product-grid" data-product-count={visibleProducts.length}>{visibleProducts.map((product) => (
          <ProductCard
            key={product.id}
            product={product}
            selectedWeight={selectedWeights[product.id] ?? '500g'}
            wishlisted={wishlist.includes(product.id)}
            homepageCollection
            ratingOverlay
            onWeightChange={onWeightChange}
            onAdd={onAdd}
            onBuyAt={onBuyAt}
            onToggleWishlist={onToggleWishlist}
            onOpenDetails={onOpenDetails}
          />
        ))}</div>}
    </section>
  )
}

function BrandLockup() {
  return <>
    <img className="brand-logo-mark" src="/sudh-makhana-logo.svg" alt="" aria-hidden="true" />
    <span className="brand-copy"><strong>{BRAND.name}</strong><small>{BRAND.tagline}</small></span>
  </>
}

function StoreFooter({ navigate }: { navigate: Navigate }) {
  const internalLink = (label: string, path: string) => <a key={path} href={path} onClick={(event) => { event.preventDefault(); navigate(path) }}>{label}</a>
  const footerRef = useRef<HTMLElement>(null)
  const [isVisible, setIsVisible] = useState(false)
  const [newsletterMessage, setNewsletterMessage] = useState('')
  const socialLinks = [
    { href: BRAND.instagramUrl, label: 'Instagram', icon: <Instagram size={17} /> },
    { href: BRAND.facebookUrl, label: 'Facebook', icon: <Facebook size={17} /> },
  ].filter((link) => link.href)
  useEffect(() => {
    const footer = footerRef.current
    if (!footer) return
    if (!('IntersectionObserver' in window)) {
      setIsVisible(true)
      return
    }
    const observer = new IntersectionObserver(([entry]) => {
      if (entry?.isIntersecting) {
        setIsVisible(true)
        observer.disconnect()
      }
    }, { threshold: 0.08 })
    observer.observe(footer)
    return () => observer.disconnect()
  }, [])
  const handleNewsletterSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    setNewsletterMessage('Newsletter sign-up is not connected yet. No subscription was made.')
  }
  const scrollToTop = () => {
    window.scrollTo({
      top: 0,
      behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth',
    })
  }
  return <footer className={`site-footer${isVisible ? ' is-visible' : ''}`} ref={footerRef}>
    <div className="footer-editorial">
      <div className="footer-editorial-copy">
        <p className="footer-kicker"><span /> A mindful little crunch</p>
        <h2>A good moment<br /><em>starts simply.</em></h2>
        <p>Explore a considered collection of makhana flavors, with clear product details and pack sizes.</p>
      </div>
      <a className="footer-explore-link" href="/shop" onClick={(event) => { event.preventDefault(); navigate('/shop') }}>
        Explore the collection <ArrowUpRight size={17} />
      </a>
      <span className="footer-editorial-ornament" aria-hidden="true">✳</span>
    </div>
    <div className="footer-main">
      <div className="footer-brand">
        <a href="/" className="brand-lockup footer-brand-lockup" onClick={(event) => { event.preventDefault(); navigate('/') }}>
          <BrandLockup />
        </a>
        <p>Thoughtful flavors, clear choices, and an easy way to prepare your order for review.</p>
        <div className="footer-socials" aria-label="Social media">
          {socialLinks.length > 0
            ? socialLinks.map((link) => <a key={link.label} href={link.href} aria-label={link.label} target="_blank" rel="noreferrer">{link.icon}</a>)
            : <><span aria-hidden="true"><Instagram size={17} /></span><span aria-hidden="true"><Facebook size={17} /></span><small>Social links coming soon</small></>}
        </div>
      </div>
      <nav className="footer-links" aria-label="Footer navigation">
        <div className="footer-link-column"><h3>Quick links</h3><div className="footer-link-list">
          {internalLink('Home', '/')}
          {internalLink('All Products', '/shop')}
          {internalLink('About Us', '/about')}
          {internalLink('Contact Us', '/contact')}
          {internalLink('FAQ', '/faq')}
        </div></div>
        <div className="footer-link-column"><h3>Shop categories</h3><div className="footer-link-list">
          {['Classic', 'Peri Peri', 'Masala', 'Cheese', 'Chocolate'].map((category) => internalLink(category, `/shop?category=${encodeURIComponent(category)}`))}
        </div></div>
        <div className="footer-link-column footer-support-column"><h3>Customer support</h3><div className="footer-link-list">
          <a href={CONTACT_LINKS.phone}><Phone size={14} />{BRAND.phone}</a>
          <a href={CONTACT_LINKS.whatsapp}><MessageCircle size={14} />WhatsApp: {BRAND.whatsappNumber}</a>
          <a href={CONTACT_LINKS.email}><Mail size={14} />{BRAND.email}</a>
          {internalLink('Shipping information', '/shipping')}
          {internalLink('Cash on Delivery', '/terms')}
          {internalLink('Returns & refunds', '/returns')}
        </div></div>
      </nav>
      <aside className="footer-newsletter">
        <p className="footer-kicker">A note from our kitchen</p>
        <h3>A little goodness<br />in your inbox.</h3>
        <p>Occasional updates from Sudh Makhana.</p>
        <form onSubmit={handleNewsletterSubmit}>
          <label className="visually-hidden" htmlFor="footer-newsletter-email">Your email address</label>
          <input id="footer-newsletter-email" type="email" name="email" autoComplete="email" placeholder="Your email address" required />
          <button type="submit" aria-label="Sign up for the newsletter"><ArrowUpRight size={18} /></button>
        </form>
        <p className="footer-newsletter-note" role="status" aria-live="polite">
          {newsletterMessage || 'Newsletter sign-up is not connected yet.'}
        </p>
      </aside>
    </div>
    <details className="image-credits">
      <summary>Image credits</summary>
      <p>
        “Phool Makhana (Roasted Fox Nuts)” by Sannidhishetty and “Makhana (Foxnut) roasted with masala and ghee” by FacetsOfNonStickPans, via Wikimedia Commons, licensed under <a href="https://creativecommons.org/licenses/by-sa/4.0/" target="_blank" rel="noreferrer">CC BY-SA 4.0</a>. See the <a href="https://commons.wikimedia.org/wiki/File:Phool_Makhana_(Roasted_Fox_Nuts).jpg" target="_blank" rel="noreferrer">first</a> and <a href="https://commons.wikimedia.org/wiki/File:Makhana_(Foxnut)_roasted_with_masala_and_ghee.jpg" target="_blank" rel="noreferrer">second</a> source pages.
      </p>
    </details>
    <div className="footer-bottom">
      <span>© {new Date().getFullYear()} {BRAND.name}.</span>
      <nav className="footer-legal-links" aria-label="Legal information">
        {internalLink('Privacy Policy', '/privacy')}
        {internalLink('Terms & Conditions', '/terms')}
        {internalLink('Shipping Policy', '/shipping')}
        {internalLink('Return & Refund Policy', '/returns')}
      </nav>
      <button className="footer-back-to-top" type="button" onClick={scrollToTop}><ArrowUp size={14} /> Back to top</button>
    </div>
  </footer>
}

function App() {
  const [cart, setCart] = useState<CartLine[]>(loadCart)
  const [wishlist, setWishlist] = useState<string[]>(loadWishlist)
  const wishlistRef = useRef(wishlist)
  const [toast, setToast] = useState<ToastMessage | null>(null)
  const toastSequence = useRef(0)
  const [storageReady, setStorageReady] = useState(false)
  const [storageWarning, setStorageWarning] = useState('')
  const [selectedWeights, setSelectedWeights] = useState<Record<string, Weight>>({})
  const [cartOpen, setCartOpen] = useState(false)
  const [checkoutOpen, setCheckoutOpen] = useState(false)
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false)
  const [search, setSearch] = useState(() => new URLSearchParams(window.location.search).get('q') ?? '')
  const [couponInput, setCouponInput] = useState('')
  const [appliedCoupon, setAppliedCoupon] = useState('')
  const [couponMessage, setCouponMessage] = useState('')
  const [customer, setCustomer] = useState<Customer>(emptyCustomer)
  const [customerFieldErrors, setCustomerFieldErrors] = useState<CustomerFieldErrors>({})
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('Cash on Delivery')
  const [formError, setFormError] = useState('')
  const [preparedOrder, setPreparedOrder] = useState<PreparedOrder | null>(loadLatestPreparedOrder)
  const [isPreparingOrder, setIsPreparingOrder] = useState(false)
  const [activeFaq, setActiveFaq] = useState<number | null>(0)
  const [currentPath, setCurrentPath] = useState(() => window.location.pathname)

  const showToast = (message: string, kind: ToastKind = 'success') => {
    toastSequence.current += 1
    setToast({ id: toastSequence.current, message, kind, exiting: false })
  }

  useEffect(() => {
    if (!toast) return
    const exitTimer = window.setTimeout(() => {
      setToast((current) => current?.id === toast.id ? { ...current, exiting: true } : current)
    }, 2700)
    const removeTimer = window.setTimeout(() => {
      setToast((current) => current?.id === toast.id ? null : current)
    }, 3000)
    return () => {
      window.clearTimeout(exitTimer)
      window.clearTimeout(removeTimer)
    }
  }, [toast?.id])

  useEffect(() => {
    const syncPath = () => {
      setCurrentPath(window.location.pathname)
      if (window.location.pathname === '/search') setSearch(new URLSearchParams(window.location.search).get('q') ?? '')
    }
    window.addEventListener('popstate', syncPath)
    return () => window.removeEventListener('popstate', syncPath)
  }, [])

  useEffect(() => {
    if (!cartOpen && !checkoutOpen) return
    const rootOverflow = document.documentElement.style.overflow
    const bodyOverflow = document.body.style.overflow
    document.documentElement.style.overflow = 'hidden'
    document.body.style.overflow = 'hidden'
    return () => {
      document.documentElement.style.overflow = rootOverflow
      document.body.style.overflow = bodyOverflow
    }
  }, [cartOpen, checkoutOpen])

  useEffect(() => {
    let warning = ''
    try {
      const cartValue = localStorage.getItem(CART_STORAGE_KEY)
      const wishlistValue = localStorage.getItem(WISHLIST_STORAGE_KEY)
      const ordersValue = localStorage.getItem(PREPARED_ORDERS_KEY)
      if (cartValue) {
        const saved: unknown = JSON.parse(cartValue)
        if (!Array.isArray(saved) || saved.some((entry) => !isCartLine(entry))) warning = 'Some saved cart data was invalid and could not be restored.'
      }
      if (wishlistValue) {
        const saved: unknown = JSON.parse(wishlistValue)
        if (!Array.isArray(saved) || saved.some((entry) => typeof entry !== 'string' || !products.some((product) => product.id === entry))) warning = 'Some saved wishlist data was invalid and could not be restored.'
      }
      if (ordersValue) {
        const saved: unknown = JSON.parse(ordersValue)
        if (!Array.isArray(saved) || saved.some((entry) => !isPreparedOrder(entry))) warning = 'Some saved order data was invalid and cannot be shown.'
      }
    } catch {
      warning = 'Browser storage is unavailable or contains unreadable data. Cart and wishlist changes may not persist.'
    }
    setStorageWarning(warning)
    setStorageReady(true)
  }, [])

  useEffect(() => {
    if (!storageReady) return
    try {
      localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(cart))
    } catch {
      setStorageWarning('Browser storage is unavailable. Cart changes will not persist after this page closes.')
    }
  }, [cart, storageReady])

  useEffect(() => {
    if (!storageReady) return
    try {
      localStorage.setItem(WISHLIST_STORAGE_KEY, JSON.stringify(wishlist))
    } catch {
      setStorageWarning('Browser storage is unavailable. Wishlist changes will not persist after this page closes.')
    }
  }, [wishlist, storageReady])

  useEffect(() => {
    const productId = currentPath.startsWith('/products/') ? currentPath.slice('/products/'.length) : ''
    const product = products.find((entry) => entry.id === productId)
    const pageTitle = product
      ? `${product.name} | ${BRAND.name}`
      : currentPath === '/' ? `${BRAND.name} — ${BRAND.tagline}`
        : currentPath === '/search' ? `Search Results | ${BRAND.name}`
          : currentPath === '/shop' || currentPath === '/shop/all' ? `All Products | ${BRAND.name}`
            : currentPath === '/about' ? `About Us | ${BRAND.name}`
              : currentPath === '/cart' ? `Cart | ${BRAND.name}`
                : currentPath === '/checkout' ? `Checkout | ${BRAND.name}`
                  : currentPath === '/order-instructions' || currentPath === '/order-success' ? `Order Instructions | ${BRAND.name}`
                    : currentPath === '/privacy' ? `Privacy Policy | ${BRAND.name}`
                      : currentPath === '/terms' ? `Terms & Conditions | ${BRAND.name}`
                        : currentPath === '/shipping' ? `Shipping & Delivery | ${BRAND.name}`
                          : currentPath === '/returns' ? `Returns & Refunds | ${BRAND.name}`
                            : currentPath === '/contact' ? `Contact Us | ${BRAND.name}`
                              : currentPath === '/faq' ? `FAQ | ${BRAND.name}`
                                : currentPath === '/reviews' ? `Customer Reviews | ${BRAND.name}`
                                  : currentPath === '/wishlist' ? `Wishlist | ${BRAND.name}`
                                    : currentPath === '/track-order' ? `Track Order | ${BRAND.name}`
                                      : currentPath === '/accessibility' ? `Accessibility | ${BRAND.name}`
                                        : currentPath === '/sitemap' ? `Sitemap | ${BRAND.name}`
                                          : currentPath.startsWith('/products/') ? `Product Not Found | ${BRAND.name}`
                                            : `Page Not Found | ${BRAND.name}`
    const description = product?.description ??
      (currentPath === '/search' ? `Search products in the ${BRAND.name} catalog.` :
        currentPath === '/privacy' ? `Learn how ${BRAND.name} uses browser storage and WhatsApp order preparation.` :
          currentPath === '/shipping' ? `Shipping charges and delivery information for ${BRAND.name}.` :
            `Browse ${BRAND.name}, product information, store policies, and customer support.`)
    document.title = pageTitle
    const setMeta = (selector: string, attribute: 'name' | 'property', key: string, content: string) => {
      let meta = document.head.querySelector<HTMLMetaElement>(selector)
      if (!meta) {
        meta = document.createElement('meta')
        meta.setAttribute(attribute, key)
        document.head.append(meta)
      }
      meta.content = content
    }
    setMeta('meta[name="description"]', 'name', 'description', description)
    setMeta('meta[property="og:title"]', 'property', 'og:title', pageTitle)
    setMeta('meta[property="og:description"]', 'property', 'og:description', description)
    setMeta('meta[property="og:type"]', 'property', 'og:type', 'website')
    const canonical = document.head.querySelector<HTMLLinkElement>('link[rel="canonical"]')
    if (BRAND.siteUrl) {
      const link = canonical ?? document.createElement('link')
      link.rel = 'canonical'
      link.href = new URL(currentPath, BRAND.siteUrl).toString()
      if (!canonical) document.head.append(link)
    } else {
      canonical?.remove()
    }
  }, [currentPath])

  const cartCount = cart.reduce((sum, item) => sum + item.quantity, 0)
  const subtotal = cart.reduce((sum, item) => {
    const product = products.find((entry) => entry.id === item.productId)
    return sum + (product?.prices[item.weight] ?? 0) * item.quantity
  }, 0)
  const delivery = subtotal === 0 || subtotal >= DELIVERY.freeAbove ? 0 : DELIVERY.fee
  const coupon = COUPONS.find((entry) => entry.code === appliedCoupon)
  const discount = coupon && subtotal >= coupon.minimumSubtotal ? Math.round(subtotal * coupon.discountPercent / 100) : 0
  const total = subtotal + delivery - discount
  const categories = Array.from(new Set(products.map((product) => product.category)))

  const addToCart = (product: Product, weight: Weight, quantity = 1, openCart = true) => {
    if (!product.inStock || !WEIGHTS.includes(weight) || !Number.isInteger(quantity) || quantity < 1) return
    setCart((current) => {
      const existingIndex = current.findIndex((line) => line.productId === product.id && line.weight === weight)
      if (existingIndex < 0) return [...current, { productId: product.id, weight, quantity }]
      return current.map((line, index) => index === existingIndex ? { ...line, quantity: line.quantity + quantity } : line)
    })
    setCartOpen(openCart)
    showToast('Product added to your cart!')
  }
  const buyAt = (product: Product, weight: Weight) => {
    setPreparedOrder(null)
    setFormError('')
    setCustomerFieldErrors({})
    addToCart(product, weight, 1, false)
    setCheckoutOpen(true)
  }
  const navigate: Navigate = (path) => {
    const url = new URL(path, window.location.origin)
    const destination = url.pathname || '/'
    window.history.pushState({}, '', `${url.pathname}${url.search}${url.hash}`)
    setCurrentPath(destination)
    if (destination === '/search' && url.searchParams.has('q')) setSearch(url.searchParams.get('q') ?? '')
    setMobileMenuOpen(false)
    setCartOpen(false)
    if (url.hash) {
      const targetId = url.hash.slice(1)
      window.requestAnimationFrame(() => {
        window.requestAnimationFrame(() => document.getElementById(targetId)?.scrollIntoView({ behavior: 'smooth' }))
      })
    } else {
      window.scrollTo({ top: 0, behavior: 'smooth' })
    }
  }
  const openProductDetails = (productId: string) => navigate(`/products/${encodeURIComponent(productId)}`)
  const handleHeaderSearch = (value: string) => {
    setSearch(value)
    if (!['/shop', '/shop/all', '/search'].includes(currentPath)) navigate('/search')
  }
  const handleSearchSubmit = (value: string) => {
    const query = value.trim()
    if (query) navigate(`/search?q=${encodeURIComponent(query)}`)
  }

  let detailProductId = ''
  if (currentPath.startsWith('/products/')) {
    try {
      detailProductId = decodeURIComponent(currentPath.slice('/products/'.length))
    } catch {
      detailProductId = '__invalid-product-id__'
    }
  }
  const detailProduct = detailProductId ? getProductById(detailProductId) : undefined
  const isShopPage = currentPath === '/shop' || currentPath === '/shop/all'
  const initialShopCategory = new URLSearchParams(window.location.search).get('category') ?? undefined
  const selectWeight = (productId: string, weight: Weight) => {
    setSelectedWeights((current) => ({ ...current, [productId]: weight }))
  }
  const toggleWishlist = (productId: string) => {
    if (!products.some((product) => product.id === productId)) return
    const removing = wishlistRef.current.includes(productId)
    const nextWishlist = removing
      ? wishlistRef.current.filter((id) => id !== productId)
      : [...new Set([...wishlistRef.current, productId])]
    wishlistRef.current = nextWishlist
    setWishlist(nextWishlist)
    showToast(removing ? 'Removed from wishlist!' : 'Added to wishlist successfully!', removing ? 'removal' : 'success')
  }
  const updateCustomerField = (field: CustomerField, value: string) => {
    setCustomer((current) => ({ ...current, [field]: value }))
    setCustomerFieldErrors((current) => {
      if (field === 'notes' || !current[field]) return current
      const next = { ...current }
      delete next[field]
      return next
    })
    setFormError('')
  }
  const updateQuantity = (productId: string, weight: Weight, change: number) => {
    const line = cart.find((entry) => entry.productId === productId && entry.weight === weight)
    if (!line || !Number.isInteger(change) || change === 0) return
    const removing = line.quantity + change <= 0
    setCart((current) => current
      .map((line) => line.productId === productId && line.weight === weight ? { ...line, quantity: line.quantity + change } : line)
      .filter((line) => line.quantity > 0))
    showToast(removing ? 'Product removed from your cart!' : 'Cart quantity updated!', removing ? 'removal' : 'success')
  }
  const changeCartWeight = (productId: string, oldWeight: Weight, newWeight: Weight) => {
    if (oldWeight === newWeight) return
    setCart((current) => {
      const source = current.find((line) => line.productId === productId && line.weight === oldWeight)
      if (!source) return current
      const target = current.find((line) => line.productId === productId && line.weight === newWeight)
      return current.flatMap((line) => {
        if (line === source) return target ? [] : [{ ...line, weight: newWeight }]
        if (target && line === target) return [{ ...line, quantity: line.quantity + source.quantity }]
        return [line]
      })
    })
  }
  const applyCoupon = () => {
    const normalized = couponInput.trim().toUpperCase()
    const match = COUPONS.find((entry) => entry.code === normalized)
    if (!match) {
      setCouponMessage('That code isn’t active right now. Try FIRST10.')
      setAppliedCoupon('')
    } else if (subtotal < match.minimumSubtotal) {
      setCouponMessage(`Add ${money(match.minimumSubtotal - subtotal)} more to use this code.`)
      setAppliedCoupon('')
    } else {
      setAppliedCoupon(match.code)
      setCouponMessage(`${match.label} applied — lovely choice!`)
    }
  }
  const placeWhatsAppOrder = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    const mobileNumber = customer.mobile.trim().replace(/[\s()-]/g, '')
    const validMobile = /^(?:\+?91)?[6-9]\d{9}$/.test(mobileNumber)
    const validEmail = !customer.email.trim() || /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(customer.email.trim())
    const validName = /^[\p{L}\p{M}][\p{L}\p{M} .'-]*$/u.test(customer.name.trim())
    const validPin = /^[1-9]\d{5}$/.test(customer.pin.trim())
    const errors: CustomerFieldErrors = {}
    if (!customer.name.trim()) errors.name = 'Enter your full name.'
    else if (!validName) errors.name = 'Use letters, spaces, apostrophes, periods, or hyphens only.'
    if (!customer.mobile.trim()) errors.mobile = 'Enter your mobile number.'
    else if (!validMobile) errors.mobile = 'Enter a valid 10-digit Indian mobile number.'
    if (customer.email.trim() && !validEmail) errors.email = 'Enter a valid email address, or leave this field empty.'
    if (!customer.address.trim()) errors.address = 'Enter your complete delivery address.'
    if (!customer.city.trim()) errors.city = 'Enter your city.'
    if (!customer.state.trim()) errors.state = 'Enter your state.'
    if (!customer.pin.trim()) errors.pin = 'Enter your PIN code.'
    else if (!validPin) errors.pin = 'Enter a valid 6-digit PIN code.'
    setCustomerFieldErrors(errors)
    if (Object.keys(errors).length > 0) {
      setFormError('Please correct the highlighted fields.')
      return
    }
    if (!cart.length) {
      setFormError('Your cart is empty. Add a little crunch before checking out.')
      return
    }
    if (!BRAND.whatsappNumber.trim()) {
      setFormError('WhatsApp ordering isn’t configured yet. Please add the business number in src/config.ts.')
      return
    }
    setFormError('')
    setIsPreparingOrder(true)
    const whatsappWindow = window.open('about:blank', '_blank')
    try {
      const items = cart.map((line) => {
        const product = products.find((entry) => entry.id === line.productId)
        if (!product) throw new Error('A product in your cart is no longer available. Please review your cart.')
        const unitPrice = product.prices[line.weight]
        return {
          productId: product.id,
          productName: product.name,
          weight: line.weight,
          quantity: line.quantity,
          unitPrice,
          lineTotal: unitPrice * line.quantity,
        }
      })
      const order = await savePreparedOrder({
        customer: { ...customer, name: customer.name.trim(), mobile: customer.mobile.trim(), email: customer.email.trim(), address: customer.address.trim(), city: customer.city.trim(), state: customer.state.trim(), pin: customer.pin.trim(), notes: customer.notes.trim() },
        items,
        subtotal,
        delivery,
        discount,
        couponCode: discount > 0 ? appliedCoupon : '',
        paymentMethod,
        total,
      })
      setPreparedOrder(order)
      if (whatsappWindow) {
        whatsappWindow.opener = null
        whatsappWindow.location.href = getWhatsAppOrderUrl(order)
      }
      setCheckoutOpen(false)
      navigate('/order-instructions')
    } catch (error) {
      whatsappWindow?.close()
      setFormError(error instanceof Error ? `We couldn’t save this prepared order. ${error.message}` : 'We couldn’t save this prepared order. Please try again.')
    } finally {
      setIsPreparingOrder(false)
    }
  }

  return (
    <>
      <div className="announcement">
        <span><Leaf size={14} /> 100% Natural & Healthy</span><i />
        <span><Truck size={15} /> Free delivery over ₹999</span><i />
        <span><Sparkles size={14} /> A little joy in every bite</span>
      </div>
      <header className="site-header">
        <a href="/" className="brand-lockup" aria-label={`${BRAND.name} home`} onClick={(event) => { event.preventDefault(); navigate('/') }}>
          <BrandLockup />
        </a>
        <nav id="main-navigation" className={`main-nav ${mobileMenuOpen ? 'is-open' : ''}`} aria-label="Main navigation">
          <a href="/" onClick={(event) => { event.preventDefault(); navigate('/') }}>Home</a>
          <a href="/shop" onClick={(event) => { event.preventDefault(); navigate('/shop') }}>Shop</a>
          <CategoryNavDropdown onNavigate={navigate} />
          <span className="nav-unavailable" aria-disabled="true" title="The Blogs destination is not available yet">Blogs</span>
          <a href="/#best-sellers" onClick={(event) => { event.preventDefault(); navigate('/#best-sellers') }}>Best Sellers</a>
          <a href="/contact" title={`Phone ${BRAND.phone} · Email ${BRAND.email} · WhatsApp ${BRAND.whatsappNumber}`} aria-label={`Contact Sudh Makhana by phone ${BRAND.phone}, email ${BRAND.email}, or WhatsApp ${BRAND.whatsappNumber}`} onClick={(event) => { event.preventDefault(); navigate('/contact') }}>Contact</a>
        </nav>
        <div className="header-actions">
          <SearchBar variant="header" value={search} onSearchChange={handleHeaderSearch} onSearchSubmit={handleSearchSubmit} onOpenProduct={openProductDetails} />
          <button type="button" className="icon-button mobile-search-trigger" onClick={() => navigate('/search')} aria-label="Search products"><Search size={19} /></button>
          <button className="icon-button wishlist-trigger" onClick={() => navigate('/wishlist')} aria-label={`Open wishlist, ${wishlist.length} items`}><Heart size={20} /><span className="wishlist-count">{wishlist.length}</span></button>
          <button className="icon-button cart-trigger" onClick={() => setCartOpen(true)} aria-label={`Open cart, ${cartCount} items`} aria-expanded={cartOpen} aria-controls="cart-drawer"><ShoppingBag size={21} /><span className="cart-count">{cartCount}</span></button>
          <button type="button" className="icon-button menu-trigger" onClick={() => setMobileMenuOpen(!mobileMenuOpen)} aria-label={mobileMenuOpen ? 'Close navigation' : 'Open navigation'} aria-expanded={mobileMenuOpen} aria-controls="main-navigation">{mobileMenuOpen ? <X /> : <Menu />}</button>
        </div>
      </header>

      {storageWarning && <p className="storage-warning" role="status">{storageWarning}</p>}
      <main className={currentPath === '/' ? 'homepage' : undefined}>
        {isShopPage
          ? <AllProductsPage search={search} onSearchChange={setSearch} onSearchSubmit={handleSearchSubmit} wishlist={wishlist} initialCategory={initialShopCategory} onAdd={addToCart} onToggleWishlist={toggleWishlist} onOpenDetails={openProductDetails} onBuyAt={buyAt} />
          : currentPath === '/search'
            ? <AllProductsPage search={search} onSearchChange={setSearch} onSearchSubmit={handleSearchSubmit} wishlist={wishlist} onAdd={addToCart} onToggleWishlist={toggleWishlist} onOpenDetails={openProductDetails} onBuyAt={buyAt} pageTitle="Search Results" pageDescription={search.trim() ? `Products matching “${search.trim()}”.` : 'Search by product, flavor, category, or description.'} />
          : detailProductId
            ? detailProduct
              ? <ProductDetailsPage product={detailProduct} wishlist={wishlist} onAdd={addToCart} onBuyAt={buyAt} onToggleWishlist={toggleWishlist} onOpenDetails={openProductDetails} onNavigate={navigate} />
              : <section className="shop-empty-state product-not-found"><h1>We couldn't find that flavor.</h1><p>This product may have moved off our shelf.</p><button className="button button-green" onClick={() => navigate('/shop')}>Browse all products <ArrowRight size={16} /></button></section>
            : currentPath === '/about'
              ? <AboutPage navigate={navigate} />
              : currentPath === '/cart'
                ? <CartPage cart={cart} cartCount={cartCount} subtotal={subtotal} delivery={delivery} discount={discount} appliedCoupon={appliedCoupon} total={total} couponInput={couponInput} couponMessage={couponMessage} onCouponInputChange={setCouponInput} onApplyCoupon={applyCoupon} onUpdateQuantity={updateQuantity} onChangeWeight={changeCartWeight} onCheckout={() => { setPreparedOrder(null); setFormError(''); setCustomerFieldErrors({}); navigate('/checkout') }} onNavigate={navigate} />
                : currentPath === '/checkout'
                  ? <CheckoutPage cart={cart} cartCount={cartCount} subtotal={subtotal} delivery={delivery} discount={discount} total={total} customer={customer} fieldErrors={customerFieldErrors} formError={formError} paymentMethod={paymentMethod} isPreparing={isPreparingOrder} onSubmit={placeWhatsAppOrder} onFieldChange={updateCustomerField} onNavigate={navigate} />
                  : currentPath === '/order-instructions' || currentPath === '/order-success'
                    ? <OrderInstructionsPage order={preparedOrder} onNavigate={navigate} onOpenWhatsApp={(order) => window.open(getWhatsAppOrderUrl(order), '_blank', 'noopener,noreferrer')} />
                    : currentPath === '/privacy'
                      ? <PolicyPage kind="privacy" navigate={navigate} />
                      : currentPath === '/terms'
                        ? <PolicyPage kind="terms" navigate={navigate} />
                        : currentPath === '/shipping'
                          ? <PolicyPage kind="shipping" navigate={navigate} />
                          : currentPath === '/returns'
                            ? <PolicyPage kind="returns" navigate={navigate} />
                            : currentPath === '/contact'
                              ? <ContactPage navigate={navigate} />
                              : currentPath === '/faq'
                                ? <FaqPage navigate={navigate} />
                                : currentPath === '/reviews'
                                  ? <ReviewsPage navigate={navigate} />
                                  : currentPath === '/wishlist'
                                    ? <WishlistPage wishlist={wishlist} onAdd={addToCart} onBuyAt={buyAt} onToggle={toggleWishlist} onOpenDetails={openProductDetails} onNavigate={navigate} />
                                    : currentPath === '/track-order'
                                      ? <TrackOrderPage navigate={navigate} />
                                      : currentPath === '/accessibility'
                                        ? <AccessibilityPage navigate={navigate} />
                                        : currentPath === '/sitemap'
                                          ? <SitemapPage navigate={navigate} />
                                          : currentPath === '/'
                                            ? <>
        <HeroCarousel slides={HERO_SLIDES} onNavigate={navigate} />

        <section className="category-section" id="shop-by-category">
          <div className="category-section-header">
            <div className="section-heading category-section-heading">
              <p className="eyebrow">Find your flavor</p>
              <div className="category-heading-title">
                <span className="category-heading-icon" aria-hidden="true"><Leaf size={17} strokeWidth={1.7} /></span>
                <h2>Shop by <em>category.</em></h2>
              </div>
              <p>Explore the flavors currently listed in the Sudh Makhana collection.</p>
            </div>
            <a className="text-link category-all-link" href="/shop" onClick={(event) => { event.preventDefault(); navigate('/shop') }}>View all categories <ArrowRight size={16} /></a>
          </div>
          <div className="category-grid">{categories.map((name) => {
            const product = products.find((entry) => entry.category === name)
            if (!product) return null
            const categoryPath = `/shop?category=${encodeURIComponent(name)}`
            return <a key={name} href={categoryPath} className="category-card" onClick={(event) => { event.preventDefault(); navigate(categoryPath) }}>
              <span className="category-card-image"><img src={product.image} alt={`${name} makhana`} loading="lazy" /></span>
              <span className="category-card-copy">
                <strong>{name} Makhana</strong>
                <span className="category-card-description">{product.description}</span>
                <span className="category-shop-link">Shop now <ArrowRight size={16} /></span>
              </span>
            </a>
          })}</div>
        </section>

        <ProductCollection id="trending" icon={Flame} eyebrow="Explore the collection" heading="Trending" highlight="Products" description="Configured trending products appear first, followed by the rest of the catalog." collection={trendingProducts} search={search} selectedWeights={selectedWeights} wishlist={wishlist} onWeightChange={selectWeight} onAdd={addToCart} onBuyAt={buyAt} onToggleWishlist={toggleWishlist} onOpenDetails={openProductDetails} />
        <ProductCollection id="new-arrivals" icon={Sparkles} eyebrow="Recently added to the catalog" heading="New" highlight="Arrivals" description="The complete catalog, ordered by its configured newest rank." collection={newArrivalProducts} search={search} selectedWeights={selectedWeights} wishlist={wishlist} onWeightChange={selectWeight} onAdd={addToCart} onBuyAt={buyAt} onToggleWishlist={toggleWishlist} onOpenDetails={openProductDetails} />
        <ProductCollection id="best-sellers" icon={Award} eyebrow="Catalog selections" heading="Best" highlight="Sellers" description="Configured best sellers appear first, followed by the rest of the catalog." collection={bestSellerProducts} search={search} selectedWeights={selectedWeights} wishlist={wishlist} onWeightChange={selectWeight} onAdd={addToCart} onBuyAt={buyAt} onToggleWishlist={toggleWishlist} onOpenDetails={openProductDetails} />
        <ProductCollection id="featured-products" icon={Star} eyebrow="A selection from the catalog" heading="Featured" highlight="Products" description="Configured featured products appear first, followed by the rest of the catalog." collection={featuredProducts} search={search} selectedWeights={selectedWeights} wishlist={wishlist} onWeightChange={selectWeight} onAdd={addToCart} onBuyAt={buyAt} onToggleWishlist={toggleWishlist} onOpenDetails={openProductDetails} />

        <section className="story-section section-pad" id="about">
          <div className="story-image"><img src="/hero-roasted-makhana.svg" alt="Illustration of makhana in a serving bowl." loading="lazy" /><div className="story-image-card"><span>✳</span><b>Sudh<br />Makhana</b></div></div>
          <div className="story-copy"><p className="eyebrow">About Sudh Makhana</p><h2>A thoughtful crunch.<br /><em>For everyday moments.</em></h2><p>{BRAND_PROFILE.introduction}</p><p>{BRAND_PROFILE.story}</p><a href="/about" className="text-link" onClick={(event) => { event.preventDefault(); navigate('/about') }}>Discover our story <ArrowRight size={16} /></a></div>
        </section>

        <section className="benefits-section" id="why-choose-us">
          <div className="benefits-intro"><p className="eyebrow light-eyebrow">Sudh Makhana</p><h2>Clear choices.<br /><em>Easy browsing.</em></h2><p>Explore configured flavors, available weights, prices, and stock status in one place.</p><a href="/shop" className="button button-cream" onClick={(event) => { event.preventDefault(); navigate('/shop') }}>Browse products <ArrowRight size={16} /></a></div>
          <div className="benefits-grid"><article><span><Search /></span><h3>Explore the range</h3><p>Browse classic, peri peri, masala, cheese, and chocolate categories.</p></article><article><span><Check /></span><h3>See configured details</h3><p>Product descriptions and availability come from the current catalog.</p></article><article><span><ShoppingBag /></span><h3>Choose your weight</h3><p>Compare the six configured pack weights and their listed prices.</p></article><article><span><MessageCircle /></span><h3>Prepare your order</h3><p>Checkout prepares a message to review and send when WhatsApp ordering is configured.</p></article></div>
        </section>

        <section className="review-section section-pad" id="reviews">
          <div className="review-heading"><p className="eyebrow">Customer feedback</p><h2>Customer reviews.</h2></div>
          <ReviewCarousel reviews={DEMO_REVIEWS} demo />
        </section>

        <section className="faq-section section-pad" id="faq">
          <div className="faq-intro"><p className="eyebrow">The little details</p><h2>Good questions.<br /><em>Honest answers.</em></h2><p>Something on your mind? Here are a few things snackers often ask.</p><a href="/contact" className="text-link" onClick={(event) => { event.preventDefault(); navigate('/contact') }}>Still curious? Say hello <ArrowRight size={16} /></a></div>
          <div className="faq-list">{[
            ['What is makhana, anyway?', 'Makhana (also known as fox nuts or lotus seeds) is a light, naturally snackable seed that has been enjoyed in India for generations. We air-pop ours for that signature delicate crunch.'],
            ['How are your makhana made?', 'We start with carefully selected makhana, air-pop them in small batches and season them with ingredients chosen for lovely, balanced flavor. They are never deep-fried.'],
            ['How do I keep my pouch fresh?', 'Keep your pouch in a cool, dry place and reseal it after opening. For the very best crunch, enjoy it within a few days of opening.'],
            ['How much is delivery?', `Delivery is ₹${DELIVERY.fee} on orders under ${money(DELIVERY.freeAbove)} and free on orders of ${money(DELIVERY.freeAbove)} or more.`],
            ['How do I place my order?', `Add your favorite pouches to your cart, enter your delivery details and prepare your order. It opens in WhatsApp at ${BRAND.whatsappNumber}; review the message and manually send it.`],
          ].map(([question, answer], index) => <div className={`faq-item ${activeFaq === index ? 'expanded' : ''}`} key={question}><button onClick={() => setActiveFaq(activeFaq === index ? null : index)} aria-expanded={activeFaq === index}><span>{question}</span><span className="faq-toggle">{activeFaq === index ? <Minus size={16} /> : <Plus size={16} />}</span></button>{activeFaq === index && <p>{answer}</p>}</div>)}</div>
        </section>

        </>
                                            : <NotFoundPage navigate={navigate} />}
      </main>

      <StoreFooter navigate={navigate} />

      <a className="floating-whatsapp" href={BRAND.whatsappNumber ? CONTACT_LINKS.whatsapp : '/contact'} onClick={(event) => { if (!BRAND.whatsappNumber) { event.preventDefault(); navigate('/contact') } }} aria-label={`Chat with Sudh Makhana on WhatsApp at ${BRAND.whatsappNumber}`}><MessageCircle size={22} /><span>Let’s chat</span></a>

      {cartOpen && <div className="overlay" onMouseDown={(event) => { if (event.target === event.currentTarget) setCartOpen(false) }}><aside id="cart-drawer" className="cart-drawer" role="dialog" aria-modal="true" aria-label="Shopping cart">
        <div className="drawer-header"><div><p className="eyebrow">Your little happy place</p><h2>Your bag <span>({cartCount})</span></h2></div><button className="close-button" onClick={() => setCartOpen(false)} aria-label="Close cart"><X /></button></div>
        {!cart.length ? <div className="empty-cart"><span className="empty-cart-icon"><ShoppingBag /></span><h3>Nothing in your bag, yet.</h3><p>Good things are only a few clicks away.</p><button className="button button-green" onClick={() => navigate('/shop')}>Shop Now <ArrowRight size={16} /></button></div> : <>
          <div className="cart-items">{cart.map((line) => {
            const product = products.find((entry) => entry.id === line.productId)!
            return <article className="cart-line" key={`${line.productId}-${line.weight}`}><img src={product.image} alt={product.name} /><div className="cart-line-info"><div className="cart-line-title"><div><small>{product.category} makhana</small><b>{product.name}</b></div><button onClick={() => updateQuantity(line.productId, line.weight, -line.quantity)} aria-label={`Remove ${product.name}`}><X size={15} /></button></div><div className="cart-line-controls"><select aria-label={`Choose ${product.name} pouch weight`} value={line.weight} onChange={(event) => changeCartWeight(line.productId, line.weight, event.target.value as Weight)}>{WEIGHTS.map((size) => <option value={size} key={size}>{size}</option>)}</select><div className="quantity-control"><button onClick={() => updateQuantity(line.productId, line.weight, -1)} aria-label="Decrease quantity"><Minus size={13} /></button><span>{line.quantity}</span><button onClick={() => updateQuantity(line.productId, line.weight, 1)} aria-label="Increase quantity"><Plus size={13} /></button></div><b>{money(product.prices[line.weight] * line.quantity)}</b></div></div></article>
          })}</div>
          <div className="coupon-box"><label htmlFor="coupon">Have a little code?</label><div><input id="coupon" value={couponInput} onChange={(event) => setCouponInput(event.target.value)} placeholder="Enter code" /><button onClick={applyCoupon}>Apply</button></div>{couponMessage && <small className={appliedCoupon ? 'coupon-success' : 'coupon-error'}>{couponMessage}</small>}</div>
          <div className="cart-totals"><div><span>Subtotal</span><b>{money(subtotal)}</b></div><div><span>Delivery</span><b>{delivery === 0 ? <span className="free-delivery">Free</span> : money(delivery)}</b></div>{discount > 0 && <div><span>Discount <small>({appliedCoupon})</small></span><b className="discount-value">−{money(discount)}</b></div>}<div className="cart-grand-total"><span>Total</span><b>{money(total)}</b></div>{subtotal > 0 && subtotal < DELIVERY.freeAbove && <p className="delivery-nudge"><Truck size={14} /> Add {money(DELIVERY.freeAbove - subtotal)} more for free delivery.</p>}</div>
          <button className="text-link cart-page-link" onClick={() => navigate('/cart')}>View full cart <ArrowRight size={15} /></button><button className="button button-green checkout-button" onClick={() => { setCartOpen(false); setPreparedOrder(null); setFormError(''); setCustomerFieldErrors({}); setCheckoutOpen(true) }}>Continue to checkout <ArrowRight size={17} /></button><p className="secure-note"><ShieldCheck size={13} /> Order details stay in this browser until you manually send the WhatsApp message.</p>
        </>}
      </aside></div>}

      {checkoutOpen && <div className="overlay checkout-overlay" onMouseDown={(event) => { if (event.target === event.currentTarget) setCheckoutOpen(false) }}><section className="checkout-modal" aria-label={preparedOrder ? 'Order prepared' : 'Checkout form'}>
        {preparedOrder ? <>
          <div className="drawer-header"><div><p className="eyebrow">Ready for your next step</p><h2>Order prepared</h2></div><button className="close-button" onClick={() => setCheckoutOpen(false)} aria-label="Close order details"><X /></button></div>
          <div className="prepared-order-screen">
            <span className="prepared-order-icon"><Check size={25} /></span>
            <p className="prepared-order-label">Your Order ID</p>
            <p className="prepared-order-id">{preparedOrder.orderId}</p>
            <p className="prepared-order-total">{money(preparedOrder.total)} <span>· {preparedOrder.items.reduce((sum, item) => sum + item.quantity, 0)} items</span></p>
            <div className="prepared-order-summary">
              <div className="prepared-summary-items">{preparedOrder.items.map((item) => <div key={`${item.productId}-${item.weight}`}><span>{item.productName} · {item.weight} × {item.quantity}</span><b>{money(item.lineTotal)}</b></div>)}</div>
              <div><span>Subtotal</span><b>{money(preparedOrder.subtotal)}</b></div>
              <div><span>Delivery</span><b>{preparedOrder.delivery ? money(preparedOrder.delivery) : 'Free'}</b></div>
              <div><span>Discount</span><b>−{money(preparedOrder.discount)}</b></div>
              <div className="prepared-summary-total"><span>Total</span><b>{money(preparedOrder.total)}</b></div>
              <div><span>Payment method</span><b>{preparedOrder.paymentMethod}</b></div>
            </div>
            <div className="submission-notice"><MessageCircle size={17} /><p><b>This order is prepared, not submitted or confirmed.</b><br />Review the message in WhatsApp and manually tap Send to submit your order. We can’t tell whether you’ve sent it.</p></div>
            <button className="button button-green prepared-whatsapp-button" onClick={() => window.open(getWhatsAppOrderUrl(preparedOrder), '_blank', 'noopener,noreferrer')}><MessageCircle size={17} /> Open WhatsApp to send</button>
            <p className="prepared-order-footnote"><ShieldCheck size={14} /> Order details are saved in this browser. You can close this screen without submitting.</p>
          </div>
        </> : <>
          <div className="drawer-header"><div><p className="eyebrow">Almost there</p><h2>Your delivery details</h2></div><button className="close-button" onClick={() => setCheckoutOpen(false)} aria-label="Close checkout"><X /></button></div><p className="checkout-intro">Tell us where to send the good stuff. We’ll prepare an order message for you to review and send in WhatsApp.</p>
          <form className="checkout-form" onSubmit={placeWhatsAppOrder} noValidate>
            <label className={`form-field full-field ${customerFieldErrors.name ? 'has-error' : ''}`}>Full name *<input autoComplete="name" required aria-invalid={Boolean(customerFieldErrors.name)} value={customer.name} onChange={(event) => updateCustomerField('name', event.target.value)} placeholder="Your name" />{customerFieldErrors.name && <span className="field-error" role="alert">{customerFieldErrors.name}</span>}</label>
            <label className={`form-field full-field ${customerFieldErrors.mobile ? 'has-error' : ''}`}>Mobile number *<input autoComplete="tel" inputMode="tel" required aria-invalid={Boolean(customerFieldErrors.mobile)} value={customer.mobile} onChange={(event) => updateCustomerField('mobile', event.target.value)} placeholder="10-digit mobile number" />{customerFieldErrors.mobile && <span className="field-error" role="alert">{customerFieldErrors.mobile}</span>}</label>
            <label className={`form-field full-field ${customerFieldErrors.email ? 'has-error' : ''}`}>Email address (optional)<input type="email" autoComplete="email" aria-invalid={Boolean(customerFieldErrors.email)} value={customer.email} onChange={(event) => updateCustomerField('email', event.target.value)} placeholder="you@example.com" />{customerFieldErrors.email && <span className="field-error" role="alert">{customerFieldErrors.email}</span>}</label>
            <label className={`form-field full-field ${customerFieldErrors.address ? 'has-error' : ''}`}>Complete delivery address *<textarea autoComplete="street-address" rows={2} required aria-invalid={Boolean(customerFieldErrors.address)} value={customer.address} onChange={(event) => updateCustomerField('address', event.target.value)} placeholder="House / flat, street, area, landmark" />{customerFieldErrors.address && <span className="field-error" role="alert">{customerFieldErrors.address}</span>}</label>
            <label className={`form-field ${customerFieldErrors.city ? 'has-error' : ''}`}>City *<input autoComplete="address-level2" required aria-invalid={Boolean(customerFieldErrors.city)} value={customer.city} onChange={(event) => updateCustomerField('city', event.target.value)} placeholder="City" />{customerFieldErrors.city && <span className="field-error" role="alert">{customerFieldErrors.city}</span>}</label>
            <label className={`form-field ${customerFieldErrors.state ? 'has-error' : ''}`}>State *<input autoComplete="address-level1" required aria-invalid={Boolean(customerFieldErrors.state)} value={customer.state} onChange={(event) => updateCustomerField('state', event.target.value)} placeholder="State" />{customerFieldErrors.state && <span className="field-error" role="alert">{customerFieldErrors.state}</span>}</label>
            <label className={`form-field full-field ${customerFieldErrors.pin ? 'has-error' : ''}`}>PIN code *<input autoComplete="postal-code" inputMode="numeric" maxLength={6} required aria-invalid={Boolean(customerFieldErrors.pin)} value={customer.pin} onChange={(event) => updateCustomerField('pin', event.target.value.replace(/\D/g, ''))} placeholder="6-digit PIN code" />{customerFieldErrors.pin && <span className="field-error" role="alert">{customerFieldErrors.pin}</span>}</label>
            <label className="form-field full-field">Order notes <textarea rows={2} value={customer.notes} onChange={(event) => setCustomer({ ...customer, notes: event.target.value })} placeholder="Anything we should know? (optional)" /></label>
            <fieldset className="payment-method full-field"><legend>Payment method</legend><label><input type="radio" name="payment-method" checked={paymentMethod === 'Cash on Delivery'} onChange={() => setPaymentMethod('Cash on Delivery')} /><span><b>Cash on Delivery</b><small>Pay when your order arrives. No online payment is taken.</small></span></label></fieldset>
            {formError && <p className="form-error full-field" role="alert">{formError}</p>}
            <div className="checkout-summary full-field"><span>{cartCount} item{cartCount === 1 ? '' : 's'} · Total</span><b>{money(total)}</b></div>
            <button className="button button-green full-field" type="submit" disabled={isPreparingOrder}><MessageCircle size={17} /> {isPreparingOrder ? 'Preparing your order…' : 'Prepare order on WhatsApp'}</button>
            <p className="whatsapp-disclaimer full-field"><ShieldCheck size={14} /> WhatsApp destination: <a href={CONTACT_LINKS.whatsapp}>{BRAND.whatsappNumber}</a>. Your order is only submitted when you manually send the message.</p>
          </form>
        </>}
      </section></div>}
      {toast && <ToastNotification toast={toast} />}
    </>
  )
}

export default App
