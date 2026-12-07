import { useMemo, useState, type FormEvent, type ReactNode } from 'react'
import { ArrowRight, ChevronDown, CircleHelp, Mail, MapPin, MessageCircle, Phone } from 'lucide-react'
import { BRAND, BRAND_PROFILE, BUSINESS_POLICIES, CONTACT_LINKS, DELIVERY, WEIGHTS } from './config'
import type { Product, ProductReview } from './products'
import { CustomerReviewCard } from './ReviewCarousel'
import { useStoreData } from './api/storeData'

export type Navigate = (path: string) => void

type PageFrameProps = {
  eyebrow: string
  title: string
  lead?: string
  navigate: Navigate
  children: ReactNode
}

function PageFrame({ eyebrow, title, lead, navigate, children }: PageFrameProps) {
  return (
    <div className="content-page">
      <nav className="page-breadcrumb" aria-label="Breadcrumb">
        <a href="/" onClick={(event) => { event.preventDefault(); navigate('/') }}>Home</a>
        <span aria-hidden="true">/</span>
        <span aria-current="page">{title}</span>
      </nav>
      <header className="content-page-heading">
        <p className="eyebrow">{eyebrow}</p>
        <h1>{title}</h1>
        {lead && <p>{lead}</p>}
      </header>
      <div className="content-page-body">{children}</div>
    </div>
  )
}

function PageLink({ to, navigate, children }: { to: string; navigate: Navigate; children: ReactNode }) {
  return <a href={to} onClick={(event) => { event.preventDefault(); navigate(to) }}>{children}</a>
}

function InfoSection({ title, children }: { title: string; children: ReactNode }) {
  return <section className="info-section"><h2>{title}</h2>{children}</section>
}

function ConfiguredValue({ value, label }: { value: string; label: string }) {
  return value
    ? <span>{value}</span>
    : <span className="not-configured">{label} has not been configured yet.</span>
}

export function AboutPage({ navigate }: { navigate: Navigate }) {
  return (
    <PageFrame eyebrow="About the brand" title={`A little about ${BRAND.name}`} lead={BRAND_PROFILE.introduction} navigate={navigate}>
      <InfoSection title="Our story"><p>{BRAND_PROFILE.story}</p></InfoSection>
      <div className="info-two-column">
        <InfoSection title="Our mission"><p>{BRAND_PROFILE.mission}</p></InfoSection>
        <InfoSection title="Our vision"><p>{BRAND_PROFILE.vision}</p></InfoSection>
      </div>
      <InfoSection title="Our values"><ul>{BRAND_PROFILE.values.map((value) => <li key={value}>{value}</li>)}</ul></InfoSection>
      <div className="info-two-column">
        <InfoSection title="Product information"><p>{BRAND_PROFILE.qualityApproach}</p></InfoSection>
        <InfoSection title="Presentation & packaging"><p>{BRAND_PROFILE.packagingApproach}</p></InfoSection>
      </div>
      <InfoSection title="Why shop here?">
        <p>Browse the configured product range, compare all six available weights and their prices, and keep selections in the store’s shared cart. Checkout prepares an order message; it is not submitted until you manually send it in WhatsApp and the business reviews and confirms it.</p>
        <PageLink to="/shop" navigate={navigate}>Explore all products <ArrowRight size={15} /></PageLink>
      </InfoSection>
    </PageFrame>
  )
}

type PolicyKind = 'privacy' | 'terms' | 'shipping' | 'returns'

const policyTitles: Record<PolicyKind, string> = {
  privacy: 'Privacy Policy',
  terms: 'Terms & Conditions',
  shipping: 'Shipping & Delivery Policy',
  returns: 'Return, Refund & Cancellation Policy',
}

export function PolicyPage({ kind, navigate }: { kind: PolicyKind; navigate: Navigate }) {
  const shipping = BUSINESS_POLICIES.shipping
  const returns = BUSINESS_POLICIES.returns

  return (
    <PageFrame eyebrow="Store information" title={policyTitles[kind]} lead="Please review this information before using the store or preparing an order." navigate={navigate}>
      {kind === 'privacy' && <>
        <InfoSection title="Information you enter"><p>The checkout form may contain your name, mobile number, optional email address, delivery address, city, state, PIN code, order notes, and selected products. This information is used in your browser to prepare the order details you choose to share.</p></InfoSection>
        <InfoSection title="Local storage"><p>The cart, wishlist, and prepared order records are stored in this browser using LocalStorage. They are not held in a store-operated backend. Anyone with access to this browser profile may be able to access or clear that data. Clearing browser storage can remove it.</p></InfoSection>
        <InfoSection title="WhatsApp and other links"><p>If you choose to open WhatsApp, the prepared message includes the order and contact details displayed on the checkout screen. The message is not sent until you manually send it. WhatsApp then handles the information under its own terms and privacy practices. External social, email, and other links are governed by their respective providers.</p></InfoSection>
        <InfoSection title="Security, privacy rights, and your choices"><p>This frontend cannot guarantee the security of your device, browser, network, or third-party services. You can remove cart and wishlist data through the site or clear this site’s browser storage. Prepared order records can also be removed by clearing site storage; doing so does not notify the business. Privacy rights depend on applicable law; because this frontend does not send this information to a store-operated server, the business cannot retrieve browser-only entries through this website. Contact the business for questions about information you choose to share with it.</p></InfoSection>
        <InfoSection title="Contact"><ContactSummary /></InfoSection>
      </>}
      {kind === 'terms' && <>
        <InfoSection title="Using the website"><p>Please use the storefront lawfully and provide accurate information when preparing an order. The website is a frontend-only product catalog and order-preparation tool.</p></InfoSection>
        <InfoSection title="Products, weights, prices, and availability"><p>Product descriptions, images, availability, weight variants ({WEIGHTS.join(', ')}), and prices come from the catalog configuration and may be updated. The cart displays the configured price for each selected product and weight. A product shown online is not guaranteed to remain available until the business confirms the order.</p></InfoSection>
        <InfoSection title="Order preparation, COD, and confirmation"><p>Submitting checkout prepares order details in this browser and opens a WhatsApp message for your review. Generating an Order ID or WhatsApp message does not submit or confirm an order. You must manually send the message; the business must then review availability, delivery details, and the order and explicitly confirm it. Cash on Delivery is the displayed payment option; no online payment is collected by this website.</p></InfoSection>
        <InfoSection title="Liability and updates"><p>Information is provided for browsing and order preparation. The business should review submitted details and confirm any order-specific terms directly with you. Applicable consumer rights are not limited by this page. Store terms may be updated; the effective business terms should be confirmed before an order is accepted.</p></InfoSection>
        <InfoSection title="Contact"><ContactSummary /></InfoSection>
      </>}
      {kind === 'shipping' && <>
        <InfoSection title="Order preparation"><p>Orders are prepared only after the customer manually sends the WhatsApp message and the business reviews and confirms the order. The preparation estimate is: <ConfiguredValue value={shipping.preparationTime} label="Order preparation time" /></p></InfoSection>
        <InfoSection title="Delivery area and estimates"><p>Configured service area: <ConfiguredValue value={shipping.serviceArea} label="Service area" /></p><p>Estimated delivery: <ConfiguredValue value={shipping.estimatedDelivery} label="Delivery timeline" /></p><p>No carrier, dispatch date, or delivery-time commitment is currently configured. Confirm availability and estimated delivery with the business before relying on a delivery date.</p></InfoSection>
        <InfoSection title="Shipping charges"><p>The storefront currently calculates ₹{DELIVERY.fee} delivery below ₹{DELIVERY.freeAbove} and free delivery at or above that configured subtotal threshold. The business should confirm applicable service area and charges when it reviews the order.</p></InfoSection>
        <InfoSection title="Delivery address and delays"><p>Provide a complete address, city, state, and valid PIN code. Address changes after order confirmation: <ConfiguredValue value={shipping.addressChanges} label="Address-change procedure" /></p><p>For a delayed delivery, contact the business using your Order ID. Delay handling details: <ConfiguredValue value={shipping.delayHandling} label="Delay-handling procedure" /></p></InfoSection>
        <InfoSection title="Damaged parcels"><p>Keep the parcel and product packaging, and contact the business with your Order ID and relevant details. Reporting window and evidence requirements: <ConfiguredValue value={shipping.damagedParcelReporting} label="Damaged-parcel reporting policy" /></p></InfoSection>
        <InfoSection title="Contact"><ContactSummary /></InfoSection>
      </>}
      {kind === 'returns' && <>
        <InfoSection title="Eligibility and non-returnable products"><p>Eligible return conditions: <ConfiguredValue value={returns.eligibleConditions} label="Return eligibility" /></p><p>Product categories that cannot be returned: <ConfiguredValue value={returns.nonReturnableProducts} label="Non-returnable product details" /></p><p>No product-specific return window or exclusions are configured here. Contact the business before ordering to confirm the applicable policy. Any rights that apply under local law remain unaffected.</p></InfoSection>
        <InfoSection title="Damaged or incorrect products"><p>Contact the business with your Order ID and a description of the issue. Keep the product and packaging while the business reviews the complaint. Reporting steps and required evidence: <ConfiguredValue value={returns.reportingProcedure} label="Complaint reporting procedure" /></p></InfoSection>
        <InfoSection title="Cancellation"><p>Cancellation conditions: <ConfiguredValue value={returns.cancellationConditions} label="Cancellation policy" /></p><p>Contact the business promptly with your Order ID. A message being prepared or sent does not itself mean that an order was accepted or cancelled.</p></InfoSection>
        <InfoSection title="Refunds"><p>Refund method: <ConfiguredValue value={returns.refundMethod} label="Refund method" /></p><p>Refund timeline: <ConfiguredValue value={returns.refundTimeline} label="Refund timeline" /></p><p>No refund guarantee or processing timeline is configured by this frontend. The business must confirm the outcome and any applicable process directly.</p></InfoSection>
        <InfoSection title="Contact"><ContactSummary /></InfoSection>
      </>}
    </PageFrame>
  )
}

function ContactSummary() {
  return <div className="contact-summary">
    <p>{BRAND.email ? <><Mail size={15} /><a href={CONTACT_LINKS.email}>{BRAND.email}</a></> : <><Mail size={15} /><ConfiguredValue value="" label="Business email" /></>}</p>
    <p>{BRAND.phone ? <><Phone size={15} /><a href={CONTACT_LINKS.phone}>{BRAND.phone}</a></> : <><Phone size={15} /><ConfiguredValue value="" label="Business phone" /></>}</p>
    {BRAND.whatsappNumber
      ? <p><MessageCircle size={15} /><a href={CONTACT_LINKS.whatsapp}>WhatsApp: {BRAND.whatsappNumber}</a></p>
      : <p><MessageCircle size={15} /><ConfiguredValue value="" label="Business WhatsApp number" /></p>}
  </div>
}

type Faq = { category: string; question: string; answer: ReactNode }

const faqs: Faq[] = [
  { category: 'Products', question: 'What product details are available?', answer: 'Each product page shows configured descriptions, available weights, prices, and stock status. Ingredients or nutrition are shown only when supplied in the product catalog.' },
  { category: 'Product weights', question: 'Which weights can I choose?', answer: `The configured options are ${WEIGHTS.join(', ')}. Each variant has its own catalog price.` },
  { category: 'Pricing', question: 'How is the total calculated?', answer: `The cart uses configured product prices, adds ₹${DELIVERY.fee} delivery below ₹${DELIVERY.freeAbove}, and applies a configured coupon only when its rules are met.` },
  { category: 'Orders', question: 'When is my order confirmed?', answer: 'A prepared order or generated Order ID is not a confirmation. You must manually send the prepared WhatsApp message, then the business must review and explicitly confirm the order.' },
  { category: 'COD', question: 'Can I pay Cash on Delivery?', answer: 'Cash on Delivery is the payment method shown in checkout. Confirm that it is accepted for your address when the business reviews your order.' },
  { category: 'WhatsApp ordering', question: 'Does the website send the WhatsApp message automatically?', answer: <>No. The website prepares a message and opens WhatsApp for <a href={CONTACT_LINKS.whatsapp}>{BRAND.whatsappNumber}</a>. You review it and manually tap Send.</> },
  { category: 'Shipping', question: 'How long does delivery take?', answer: BUSINESS_POLICIES.shipping.estimatedDelivery || 'A delivery estimate has not been configured. Please ask the business to confirm an estimate for your location.' },
  { category: 'Returns', question: 'Can I return a product?', answer: BUSINESS_POLICIES.returns.eligibleConditions || 'Return eligibility and reporting details have not been configured. Contact the business before ordering; applicable legal rights remain unaffected.' },
  { category: 'Refunds', question: 'How long will a refund take?', answer: BUSINESS_POLICIES.returns.refundTimeline || 'A refund method and timeline have not been configured. The business must confirm any refund directly.' },
  { category: 'Contact support', question: 'How can I contact support?', answer: <>Email <a href={CONTACT_LINKS.email}>{BRAND.email}</a>, call <a href={CONTACT_LINKS.phone}>{BRAND.phone}</a>, or message us on <a href={CONTACT_LINKS.whatsapp}>WhatsApp at {BRAND.whatsappNumber}</a>. Include your Order ID when asking about an order.</> },
]

export function FaqPage({ navigate }: { navigate: Navigate }) {
  const [openFaq, setOpenFaq] = useState<string | null>(null)
  const categories = [...new Set(faqs.map((faq) => faq.category))]
  return <PageFrame eyebrow="Help & information" title="Frequently Asked Questions" lead="Straightforward answers about products, orders, delivery, and support." navigate={navigate}>
    {categories.map((category) => <section className="faq-category" key={category}><h2>{category}</h2>{faqs.filter((faq) => faq.category === category).map((faq) => {
      const id = `faq-${faq.category.toLowerCase().replace(/\s+/g, '-')}`
      const isOpen = openFaq === faq.question
      return <article className={`info-faq-item ${isOpen ? 'is-open' : ''}`} key={faq.question}>
        <h3><button aria-expanded={isOpen} aria-controls={`${id}-answer`} onClick={() => setOpenFaq(isOpen ? null : faq.question)}>{faq.question}<ChevronDown size={18} /></button></h3>
        <div id={`${id}-answer`} hidden={!isOpen}><p>{faq.answer}</p></div>
      </article>
    })}</section>)}
  </PageFrame>
}

export function ReviewsPage({ navigate }: { navigate: Navigate }) {
  const { products, reviews } = useStoreData()
  const [rating, setRating] = useState('all')
  const [sort, setSort] = useState<'newest' | 'rating-high' | 'rating-low'>('newest')
  const visibleReviews = useMemo(() => reviews
    .filter((review) => rating === 'all' || review.rating === Number(rating))
    .slice()
    .sort((a, b) => sort === 'rating-high' ? b.rating - a.rating : sort === 'rating-low' ? a.rating - b.rating : 0), [rating, sort])
  return <PageFrame eyebrow="Customer feedback" title="Customer Reviews" lead="Only reviews entered in the store’s review data are shown here." navigate={navigate}>
    {reviews.length ? <>
      <div className="review-controls"><label>Rating <select value={rating} onChange={(event) => setRating(event.target.value)}><option value="all">All ratings</option>{[5, 4, 3, 2, 1].filter((value) => reviews.some((review) => review.rating === value)).map((value) => <option key={value} value={value}>{value} stars</option>)}</select></label><label>Sort <select value={sort} onChange={(event) => setSort(event.target.value as typeof sort)}><option value="newest">Configured order</option><option value="rating-high">Highest rating</option><option value="rating-low">Lowest rating</option></select></label></div>
      <div className="review-page-grid">{visibleReviews.map((review) => <ReviewItem key={`${review.productId}-${review.author}`} review={review} products={products} />)}</div>
      {!visibleReviews.length && <p className="empty-page-message">No reviews match that rating.</p>}
    </> : <div className="page-empty-state"><CircleHelp size={25} /><h2>No reviews have been added</h2><p>Customer ratings and testimonials will appear here only after genuine review data is provided.</p></div>}
  </PageFrame>
}

function ReviewItem({ review, products }: { review: ProductReview; products: Product[] }) {
  const product = products.find((entry) => entry.id === review.productId)
  return <CustomerReviewCard review={review} productName={product?.name} className="review-page-card" />
}

type ContactForm = { name: string; email: string; phone: string; message: string }
type ContactErrors = Partial<Record<keyof ContactForm, string>>

export function ContactPage({ navigate }: { navigate: Navigate }) {
  const [form, setForm] = useState<ContactForm>({ name: '', email: '', phone: '', message: '' })
  const [errors, setErrors] = useState<ContactErrors>({})
  const [status, setStatus] = useState('')
  const update = (field: keyof ContactForm, value: string) => {
    setForm((current) => ({ ...current, [field]: value }))
    setErrors((current) => { const next = { ...current }; delete next[field]; return next })
    setStatus('')
  }
  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    const next: ContactErrors = {}
    if (!form.name.trim()) next.name = 'Enter your name.'
    if (!form.email.trim()) next.email = 'Enter your email address.'
    else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.trim())) next.email = 'Enter a valid email address.'
    if (form.phone.trim() && !/^(?:91)?[6-9]\d{9}$/.test(form.phone.trim().replace(/[\s()+-]/g, ''))) next.phone = 'Enter a valid 10-digit mobile number, with or without the +91 country code.'
    if (!form.message.trim()) next.message = 'Enter a message.'
    setErrors(next)
    if (Object.keys(next).length) return
    if (BRAND.email) {
      const subject = encodeURIComponent(`Website enquiry from ${form.name.trim()}`)
      const body = encodeURIComponent(`${form.message.trim()}\n\nName: ${form.name.trim()}\nEmail: ${form.email.trim()}${form.phone.trim() ? `\nPhone: ${form.phone.trim()}` : ''}`)
      window.location.href = `${CONTACT_LINKS.email}?subject=${subject}&body=${body}`
      setStatus('Your email app should open with this message. The website itself has not sent it.')
    } else {
      setStatus('Your form is valid, but this website has no message-delivery service and no business email is configured. No message was sent.')
    }
  }
  return <PageFrame eyebrow="We’re here to help" title="Contact Us" lead="Use the configured details below or prepare an enquiry. This site does not send contact forms to a server." navigate={navigate}>
    <div className="contact-page-layout">
      <section className="contact-details-panel" aria-label="Business contact details">
        <h2>Business contact</h2>
        <p><Phone size={17} />{BRAND.phone ? <a href={CONTACT_LINKS.phone}>{BRAND.phone}</a> : <ConfiguredValue value="" label="Phone number" />}</p>
        <p><Mail size={17} />{BRAND.email ? <a href={CONTACT_LINKS.email}>{BRAND.email}</a> : <ConfiguredValue value="" label="Email address" />}</p>
        <p><MapPin size={17} /><ConfiguredValue value={BRAND.address} label="Business address" /></p>
        {BRAND.whatsappNumber
          ? <a className="button button-green" href={CONTACT_LINKS.whatsapp}><MessageCircle size={17} /> WhatsApp: {BRAND.whatsappNumber}</a>
          : <p className="not-configured"><MessageCircle size={17} />WhatsApp contact is not configured.</p>}
      </section>
      <form className="contact-form" onSubmit={submit} noValidate>
        <h2>Send an enquiry</h2>
        <label className={errors.name ? 'has-error' : ''}>Name *<input autoComplete="name" value={form.name} onChange={(event) => update('name', event.target.value)} aria-invalid={Boolean(errors.name)} />{errors.name && <span role="alert">{errors.name}</span>}</label>
        <label className={errors.email ? 'has-error' : ''}>Email *<input type="email" autoComplete="email" value={form.email} onChange={(event) => update('email', event.target.value)} aria-invalid={Boolean(errors.email)} />{errors.email && <span role="alert">{errors.email}</span>}</label>
        <label className={errors.phone ? 'has-error' : ''}>Phone (optional)<input type="tel" autoComplete="tel" value={form.phone} onChange={(event) => update('phone', event.target.value)} aria-invalid={Boolean(errors.phone)} />{errors.phone && <span role="alert">{errors.phone}</span>}</label>
        <label className={errors.message ? 'has-error' : ''}>Message *<textarea rows={5} value={form.message} onChange={(event) => update('message', event.target.value)} aria-invalid={Boolean(errors.message)} />{errors.message && <span role="alert">{errors.message}</span>}</label>
        <button className="button button-green" type="submit">Continue with enquiry <ArrowRight size={16} /></button>
        {status && <p className="contact-form-status" role="status">{status}</p>}
      </form>
    </div>
  </PageFrame>
}

export function TrackOrderPage({ navigate }: { navigate: Navigate }) {
  const [orderId, setOrderId] = useState('')
  const [error, setError] = useState('')
  const [message, setMessage] = useState('')
  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    const normalized = orderId.trim().toUpperCase()
    if (!/^MKH-\d{8}-\d{4}$/.test(normalized)) {
      setError('Enter an Order ID in the format MKH-YYYYMMDD-0001.')
      setMessage('')
      return
    }
    setError('')
    setMessage(`This frontend does not receive courier or live-status updates. Contact the business with Order ID ${normalized} for an update. No live tracking result is available.`)
  }
  return <PageFrame eyebrow="Order information" title="Track an Order" lead="This storefront has no courier integration or live tracking service." navigate={navigate}>
    <InfoSection title="Get an order update"><p>Enter the Order ID shown on your prepared-order screen. The ID helps you refer to an order when you contact the business; it does not reveal a delivery status on this website.</p>
      <form className="track-order-form" onSubmit={submit} noValidate><label htmlFor="track-order-id">Order ID</label><input id="track-order-id" value={orderId} onChange={(event) => { setOrderId(event.target.value); setError(''); setMessage('') }} placeholder="MKH-YYYYMMDD-0001" aria-invalid={Boolean(error)} />{error && <span className="field-error" role="alert">{error}</span>}<button className="button button-green">Continue</button></form>
      {message && <p className="track-order-message" role="status">{message}</p>}
    </InfoSection>
    <InfoSection title="Contact details"><ContactSummary /></InfoSection>
  </PageFrame>
}

const pageRoutes = [
  ['Home', '/'], ['About Us', '/about'], ['All Products', '/shop'], ['Search Results', '/search'], ['Cart', '/cart'], ['Checkout', '/checkout'],
  ['Order Instructions', '/order-instructions'], ['Privacy Policy', '/privacy'], ['Terms & Conditions', '/terms'], ['Shipping & Delivery Policy', '/shipping'],
  ['Return, Refund & Cancellation Policy', '/returns'], ['Contact Us', '/contact'], ['FAQ', '/faq'], ['Customer Reviews', '/reviews'], ['Wishlist', '/wishlist'],
  ['Track Order Information', '/track-order'], ['Accessibility Information', '/accessibility'], ['Sitemap', '/sitemap'],
] as const

export function AccessibilityPage({ navigate }: { navigate: Navigate }) {
  return <PageFrame eyebrow="Website information" title="Accessibility" lead="Information about using this storefront with different input methods and assistive technologies." navigate={navigate}>
    <InfoSection title="Using the site"><p>Use the site navigation and native form controls with a keyboard. Interactive elements have visible focus styles, labels, and accessible names where applicable. FAQ questions use buttons with expanded-state information. Product images include descriptive alternative text; decorative images are hidden from assistive technology.</p></InfoSection>
    <InfoSection title="Known limitations"><p>This frontend has not been certified against a formal accessibility standard. Some third-party browser, font, and image behavior is outside the site’s control. If content is difficult to use, contact the business using the details shown on the <PageLink to="/contact" navigate={navigate}>Contact Us page</PageLink>.</p></InfoSection>
  </PageFrame>
}

export function SitemapPage({ navigate }: { navigate: Navigate }) {
  const { products } = useStoreData()
  return <PageFrame eyebrow="Browse the website" title="Sitemap" lead="A list of the main pages and configured product details." navigate={navigate}>
    <div className="sitemap-grid"><section><h2>Store pages</h2><ul>{pageRoutes.map(([label, path]) => <li key={path}><PageLink to={path} navigate={navigate}>{label}</PageLink></li>)}</ul></section><section><h2>Products</h2><ul>{products.map((product) => <li key={product.id}><PageLink to={`/products/${encodeURIComponent(product.id)}`} navigate={navigate}>{product.name}</PageLink></li>)}</ul></section></div>
  </PageFrame>
}

export function NotFoundPage({ navigate }: { navigate: Navigate }) {
  return <PageFrame eyebrow="Page not found" title="We couldn’t find that page" lead="The link may be outdated, or the address may have been entered incorrectly." navigate={navigate}>
    <div className="page-empty-state"><CircleHelp size={28} /><p>Try the store homepage or browse the current product catalog.</p><div className="page-action-row"><PageLink to="/" navigate={navigate}>Go home</PageLink><PageLink to="/shop" navigate={navigate}>Browse products <ArrowRight size={15} /></PageLink></div></div>
  </PageFrame>
}
