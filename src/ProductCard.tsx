import { useRef, useState } from 'react'
import { Heart, Plus, ShoppingBag, Star } from 'lucide-react'
import { WEIGHTS, type Weight } from './config'
import { getProductReviewSummary, type Product } from './products'
import { useStoreData } from './api/storeData'

export type ProductCardProps = {
  product: Product
  selectedWeight: Weight
  wishlisted: boolean
  onWeightChange: (productId: string, weight: Weight) => void
  onAdd: (product: Product, weight: Weight) => void
  onToggleWishlist: (productId: string) => void
  onOpenDetails: (productId: string) => void
  onBuyAt?: (product: Product, weight: Weight) => void
  allowAlternateImage?: boolean
  homepageCollection?: boolean
  ratingOverlay?: boolean
  compactCatalog?: boolean
  hideDescription?: boolean
  wishlistCard?: boolean
}

const money = (amount: number) => `₹${amount.toLocaleString('en-IN')}`

export function ProductCard({ product, selectedWeight, wishlisted, onWeightChange, onAdd, onToggleWishlist, onOpenDetails, onBuyAt, allowAlternateImage = true, homepageCollection = false, ratingOverlay = false, compactCatalog = false, hideDescription = false, wishlistCard = false }: ProductCardProps) {
  const { products, reviews } = useStoreData()
  const [showAlternateImage, setShowAlternateImage] = useState(false)
  const imagePointerType = useRef<string | null>(null)
  const review = getProductReviewSummary(product.id, reviews)
  const homepageSampleRating = homepageCollection ? product.homepageSampleRating : undefined
  const price = product.prices[selectedWeight]
  const hasAlternateImage = homepageCollection && allowAlternateImage && Boolean(product.alternateImage)
  const compareAt = homepageCollection
    ? product.homepageCompareAt?.[selectedWeight]
    : product.compareAt?.[selectedWeight]
  const ratingValue = review?.averageRating ?? homepageSampleRating
  const ratingLabel = review
    ? `${review.averageRating.toFixed(1)} out of 5 from ${review.reviewCount} reviews`
    : homepageSampleRating !== undefined
      ? `Sample rating ${homepageSampleRating.toFixed(1)} out of 5; not customer reviews`
      : undefined
  const validCompareAt = typeof compareAt === 'number' && Number.isFinite(compareAt) && compareAt > price ? compareAt : null
  const savings = validCompareAt ? validCompareAt - price : 0
  const discountPercent = validCompareAt ? Math.round((savings / validCompareAt) * 100) : 0
  const lowestConfiguredPrice = Math.min(...products.filter((entry) => entry.inStock).map((entry) => entry.prices[selectedWeight]))
  const homepageBadges: { label: string; kind: string }[] = []
  if (homepageCollection && product.inStock) {
    if (validCompareAt) homepageBadges.push({ label: `-${discountPercent}% OFF`, kind: 'discount' })
    if (price === lowestConfiguredPrice) homepageBadges.push({ label: 'Lowest Price', kind: 'lowest-price' })
    if (product.badge) homepageBadges.push({ label: product.badge, kind: 'flavor' })
  }
  const productPath = `/products/${encodeURIComponent(product.id)}`
  const addButton = (
    <button className="add-button" onClick={() => onAdd(product, selectedWeight)} disabled={!product.inStock} aria-label={`${product.inStock ? 'Add' : 'Unavailable'} ${product.name}, ${selectedWeight}, ${product.inStock ? 'to cart' : ''}`}>
      {product.inStock ? <><Plus size={16} /><span>Add to Cart</span></> : <span>Out of stock</span>}
    </button>
  )

  return (
    <article
      className={`product-card ${product.inStock ? '' : 'product-card-unavailable'}`}
      onClick={(event) => {
        if (!homepageCollection || compactCatalog) return
        const target = event.target
        if (target instanceof Element && target.closest('a, button, input, select, textarea')) return
        onOpenDetails(product.id)
      }}
    >
      <div className={`product-image ${homepageCollection ? 'homepage-product-image' : ''}`} style={{ backgroundColor: product.accent }}>
        {homepageCollection
          ? <a
              className={`homepage-product-image-link ${showAlternateImage ? 'is-alternate' : ''}`}
              href={productPath}
              aria-label={hasAlternateImage ? `View ${product.name} details; tap the image to switch photos` : `View ${product.name} details`}
              onPointerDown={(event) => { imagePointerType.current = event.pointerType }}
              onClick={(event) => {
                event.preventDefault()
                const isTouch = imagePointerType.current === 'touch'
                imagePointerType.current = null
                if (isTouch && hasAlternateImage) {
                  setShowAlternateImage((current) => !current)
                  return
                }
                onOpenDetails(product.id)
              }}
            >
              <img className="homepage-primary-image" src={product.image} alt={`${product.name} makhana`} loading="lazy" decoding="async" />
              {hasAlternateImage && <img className="homepage-alternate-image" src={product.alternateImage} alt="" aria-hidden="true" loading="lazy" decoding="async" />}
            </a>
          : <img src={product.image} alt={product.name} loading="lazy" decoding="async" />}
        {homepageCollection && homepageBadges.length > 0 && <div className="homepage-product-badges">
          {homepageBadges.map((badge) => <span className={`homepage-product-badge is-${badge.kind}`} key={badge.kind}>{badge.label}</span>)}
        </div>}
        {compactCatalog && ratingValue !== undefined && <span className="catalog-rating-overlay" role="img" aria-label={ratingLabel}>
          <b>{ratingValue.toFixed(1)}</b><Star size={13} fill="currentColor" aria-hidden="true" />
        </span>}
        {ratingOverlay && ratingValue !== undefined && <span className="homepage-rating-overlay" role="img" aria-label={ratingLabel}>
          <b>{ratingValue.toFixed(1)}</b><Star size={13} fill="currentColor" aria-hidden="true" />
        </span>}
        {!homepageCollection && product.badge && <span className="product-badge">{product.badge}</span>}
        {!product.inStock && <span className="product-badge stock-badge">Out of stock</span>}
        <button className={`wishlist-button ${wishlisted ? 'wishlisted' : ''}`} onClick={() => onToggleWishlist(product.id)} aria-pressed={wishlisted} aria-label={`${wishlisted ? 'Remove' : 'Add'} ${product.name} ${wishlisted ? 'from' : 'to'} wishlist`}>
          <Heart size={18} fill={wishlisted ? 'currentColor' : 'none'} />
        </button>
      </div>
      <div className="product-info">
        <div className="product-title-row">
          <div><p className="product-category">{product.category} makhana</p><h3>{homepageCollection
            ? <a className="homepage-product-title-link" href={productPath} onClick={(event) => { event.preventDefault(); onOpenDetails(product.id) }}>{product.name}</a>
            : product.name}</h3></div>
        </div>
        {!wishlistCard && !compactCatalog && !(ratingOverlay && ratingValue !== undefined) && <div className="product-review-summary">
          {review
            ? <span className="product-rating" role="img" aria-label={`${review.averageRating.toFixed(1)} out of 5 from ${review.reviewCount} reviews`}>
              <span className="homepage-rating-stars" aria-hidden="true">{Array.from({ length: 5 }, (_, index) => <Star key={index} size={11} fill={index + 1 <= review.averageRating ? 'currentColor' : 'none'} />)}</span>
              <b>{review.averageRating.toFixed(1)}</b><span>({review.reviewCount} {review.reviewCount === 1 ? 'review' : 'reviews'})</span>
            </span>
            : homepageSampleRating !== undefined
              ? <span className="product-rating homepage-sample-rating" role="img" aria-label={`Sample rating ${homepageSampleRating.toFixed(1)} out of 5; not customer reviews`}>
                <span className="homepage-rating-stars" aria-hidden="true">{Array.from({ length: 5 }, (_, index) => <Star key={index} size={11} fill={index + 1 <= Math.round(homepageSampleRating) ? 'currentColor' : 'none'} />)}</span>
                <b>{homepageSampleRating.toFixed(1)}</b>
              </span>
            : <span className="product-no-reviews-state">
              <span className="product-empty-stars" aria-hidden="true">{Array.from({ length: 5 }, (_, index) => <Star key={index} size={11} />)}</span>
              <span className="product-no-reviews">{homepageCollection ? 'New – No reviews yet' : 'No reviews yet'}</span>
            </span>}
        </div>}
        {!wishlistCard && !hideDescription && <p className="product-description">{product.description}</p>}
        {!homepageCollection && !wishlistCard && <p className={`product-stock-label ${product.inStock ? 'is-available' : 'is-unavailable'}`}>
          <span aria-hidden="true" />{product.inStock ? 'In stock' : 'Out of stock'}
        </p>}
        <label className="weight-label">Choose your pouch</label>
        <div className="weight-picker">{WEIGHTS.map((size) => <button key={size} className={selectedWeight === size ? 'weight-option selected' : 'weight-option'} onClick={() => onWeightChange(product.id, size)}>{size}</button>)}</div>
        <div className="product-bottom">
          <div className="product-pricing">
            <div className="product-price-line">
              {homepageCollection
                ? <>
                  {validCompareAt
                    ? <><span className="homepage-discount-percent">↓{discountPercent}%</span><del className="homepage-compare-price">{money(validCompareAt)}</del></>
                    : <span className="selling-price-label">Selling price</span>}
                  <span className="price">{money(price)}</span>
                  <span className="homepage-selected-weight">{selectedWeight}</span>
                </>
                : <>
                  {wishlistCard && validCompareAt && <span className="homepage-discount-percent">↓{discountPercent}%</span>}
                  {validCompareAt && (wishlistCard
                    ? <del className="homepage-compare-price">{money(validCompareAt)}</del>
                    : <><span className="mrp-label">MRP</span><del>{money(validCompareAt)}</del></>)}
                  <span className="price">{money(price)}</span>
                  {wishlistCard && <span className="homepage-selected-weight">{selectedWeight}</span>}
                </>}
            </div>
            {validCompareAt && <span className={`product-savings ${homepageCollection ? 'homepage-product-savings' : ''} ${wishlistCard ? 'wishlist-product-savings' : ''}`}>{homepageCollection || wishlistCard ? 'Save' : `${discountPercent}% off · Save`} {money(savings)}</span>}
          </div>
          {!homepageCollection && addButton}
          {wishlistCard && onBuyAt && <button className="buy-at-button wishlist-buy-at" type="button" onClick={() => onBuyAt(product, selectedWeight)} disabled={!product.inStock} aria-label={`Buy At ${product.name}, ${selectedWeight}`}>
            <ShoppingBag size={15} /><span>Buy At</span>
          </button>}
        </div>
        {!homepageCollection && !wishlistCard && <button className="product-details-link" onClick={() => onOpenDetails(product.id)}>Product details <span>→</span></button>}
      </div>
      {homepageCollection && <div className="homepage-product-actions">
        {addButton}
        {onBuyAt && <button
          className="buy-at-button"
          type="button"
          onClick={() => onBuyAt(product, selectedWeight)}
          disabled={!product.inStock}
          aria-label={`Buy At ${product.name}, ${selectedWeight}`}
        >
          <ShoppingBag size={15} /><span>Buy At</span>
        </button>}
      </div>}
    </article>
  )
}
