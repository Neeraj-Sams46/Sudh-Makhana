import { useEffect, useMemo, useRef, useState } from 'react'
import {
  ArrowRight, Check, ChevronDown, Heart, Leaf, Minus, Plus, Search, SlidersHorizontal, Star, X,
} from 'lucide-react'
import { WEIGHTS, type Weight } from './config'
import { ProductCard } from './ProductCard'
import { getProductReviewSummary, products, type Product, type ProductCollection } from './products'
import { SearchBar } from './SearchBar'

type Availability = 'in-stock' | 'out-of-stock'
type SortMode = 'featured' | 'newest' | 'price-low' | 'price-high' | 'name' | 'best-selling'

const PRODUCT_LIMIT = 21
const PRODUCT_BATCH_SIZE = 10
const LOAD_MORE_DELAY_MS = 140
const PRICE_MAX = Math.ceil(Math.max(...products.slice(0, PRODUCT_LIMIT).flatMap((product) => Object.values(product.prices))) / 100) * 100
const productTypes: { value: ProductCollection; label: string }[] = [
  { value: 'trending', label: 'Trending' },
  { value: 'new-arrival', label: 'New Arrivals' },
  { value: 'best-seller', label: 'Best Sellers' },
  { value: 'featured', label: 'Featured' },
]
const availabilityOptions: { value: Availability; label: string }[] = [
  { value: 'in-stock', label: 'In Stock' },
  { value: 'out-of-stock', label: 'Out of Stock' },
]
const money = (amount: number) => `₹${amount.toLocaleString('en-IN')}`

function toggleItem<T extends string>(items: T[], item: T): T[] {
  return items.includes(item) ? items.filter((entry) => entry !== item) : [...items, item]
}

type AllProductsPageProps = {
  search: string
  onSearchChange: (value: string) => void
  onSearchSubmit: (value: string) => void
  wishlist: string[]
  onAdd: (product: Product, weight: Weight) => void
  onToggleWishlist: (productId: string) => void
  onOpenDetails: (productId: string) => void
  onBuyAt?: (product: Product, weight: Weight) => void
  initialCategory?: string
  pageTitle?: string
  pageDescription?: string
}

export function AllProductsPage({ search, onSearchChange, onSearchSubmit, wishlist, onAdd, onToggleWishlist, onOpenDetails, onBuyAt, initialCategory, pageTitle, pageDescription }: AllProductsPageProps) {
  const [selectedCategories, setSelectedCategories] = useState<string[]>(() =>
    initialCategory && products.some((product) => product.category === initialCategory) ? [initialCategory] : [],
  )
  const [selectedWeights, setSelectedWeights] = useState<Weight[]>([])
  const [selectedAvailability, setSelectedAvailability] = useState<Availability[]>([])
  const [selectedTypes, setSelectedTypes] = useState<ProductCollection[]>([])
  const [minPrice, setMinPrice] = useState(0)
  const [maxPrice, setMaxPrice] = useState(PRICE_MAX)
  const [sortMode, setSortMode] = useState<SortMode>('featured')
  const [cardWeights, setCardWeights] = useState<Record<string, Weight>>({})
  const [filterDrawerOpen, setFilterDrawerOpen] = useState(false)
  const [visibleCount, setVisibleCount] = useState(PRODUCT_BATCH_SIZE)
  const [isLoadingMore, setIsLoadingMore] = useState(false)
  const loadMoreSentinelRef = useRef<HTMLDivElement>(null)
  const loadMoreTimerRef = useRef<number | null>(null)
  const loadingMoreRef = useRef(false)
  const catalog = useMemo(() => products.slice(0, PRODUCT_LIMIT), [])
  const categories = Array.from(new Set(catalog.map((product) => product.category)))

  useEffect(() => {
    if (!initialCategory || selectedCategories.includes(initialCategory)) return
    const url = new URL(window.location.href)
    if (url.searchParams.get('category') !== initialCategory) return
    url.searchParams.delete('category')
    window.history.replaceState(window.history.state, '', `${url.pathname}${url.search}${url.hash}`)
  }, [initialCategory, selectedCategories])

  const visibleProducts = useMemo(() => {
    const query = search.trim().toLocaleLowerCase()
    const filtered = catalog.filter((product) => {
      const searchableText = `${product.name} ${product.category} ${product.flavor} ${product.description}`.toLocaleLowerCase()
      const matchesSearch = !query || searchableText.includes(query)
      const matchesCategory = !selectedCategories.length || selectedCategories.includes(product.category)
      const matchesWeight = !selectedWeights.length || selectedWeights.some((weight) => product.prices[weight] !== undefined)
      const priceWeights = selectedWeights.length ? selectedWeights : [cardWeights[product.id] ?? '500g']
      const matchesPrice = priceWeights.some((weight) => product.prices[weight] >= minPrice && product.prices[weight] <= maxPrice)
      const availability: Availability = product.inStock ? 'in-stock' : 'out-of-stock'
      const matchesAvailability = !selectedAvailability.length || selectedAvailability.includes(availability)
      const matchesType = !selectedTypes.length || selectedTypes.some((type) => product.collections.includes(type))
      return matchesSearch && matchesCategory && matchesWeight && matchesPrice && matchesAvailability && matchesType
    })

    return filtered.sort((a, b) => {
      const weightA = selectedWeights[0] ?? cardWeights[a.id] ?? '500g'
      const weightB = selectedWeights[0] ?? cardWeights[b.id] ?? '500g'
      switch (sortMode) {
        case 'newest':
          return b.newestRank - a.newestRank || a.name.localeCompare(b.name)
        case 'price-low':
          return a.prices[weightA] - b.prices[weightB] || a.name.localeCompare(b.name)
        case 'price-high':
          return b.prices[weightB] - a.prices[weightA] || a.name.localeCompare(b.name)
        case 'name':
          return a.name.localeCompare(b.name)
        case 'best-selling':
          return (a.bestSellerRank ?? Number.MAX_SAFE_INTEGER) - (b.bestSellerRank ?? Number.MAX_SAFE_INTEGER) || a.name.localeCompare(b.name)
        case 'featured':
        default:
          return (a.featuredRank ?? Number.MAX_SAFE_INTEGER) - (b.featuredRank ?? Number.MAX_SAFE_INTEGER) || a.name.localeCompare(b.name)
      }
    })
  }, [catalog, search, selectedCategories, selectedWeights, selectedAvailability, selectedTypes, minPrice, maxPrice, cardWeights, sortMode])

  useEffect(() => {
    setVisibleCount(PRODUCT_BATCH_SIZE)
    setIsLoadingMore(false)
    loadingMoreRef.current = false
    if (loadMoreTimerRef.current !== null) {
      window.clearTimeout(loadMoreTimerRef.current)
      loadMoreTimerRef.current = null
    }
  }, [visibleProducts])

  useEffect(() => {
    const sentinel = loadMoreSentinelRef.current
    if (!sentinel || visibleCount >= visibleProducts.length) return

    const observer = new IntersectionObserver((entries) => {
      if (!entries.some((entry) => entry.isIntersecting) || loadingMoreRef.current) return

      loadingMoreRef.current = true
      setIsLoadingMore(true)
      loadMoreTimerRef.current = window.setTimeout(() => {
        setVisibleCount((current) => Math.min(current + PRODUCT_BATCH_SIZE, visibleProducts.length))
        setIsLoadingMore(false)
        loadingMoreRef.current = false
        loadMoreTimerRef.current = null
      }, LOAD_MORE_DELAY_MS)
    }, { rootMargin: '280px 0px' })

    observer.observe(sentinel)
    return () => observer.disconnect()
  }, [visibleCount, visibleProducts.length])

  useEffect(() => () => {
    if (loadMoreTimerRef.current !== null) window.clearTimeout(loadMoreTimerRef.current)
  }, [])

  const clearAllFilters = () => {
    setSelectedCategories([])
    setSelectedWeights([])
    setSelectedAvailability([])
    setSelectedTypes([])
    setMinPrice(0)
    setMaxPrice(PRICE_MAX)
    onSearchChange('')
  }
  const hasPriceFilter = minPrice > 0 || maxPrice < PRICE_MAX
  const chips = [
    ...selectedCategories.map((value) => ({ key: `category-${value}`, label: value, remove: () => setSelectedCategories((current) => current.filter((entry) => entry !== value)) })),
    ...selectedWeights.map((value) => ({ key: `weight-${value}`, label: value, remove: () => setSelectedWeights((current) => current.filter((entry) => entry !== value)) })),
    ...selectedAvailability.map((value) => ({ key: `availability-${value}`, label: value === 'in-stock' ? 'In Stock' : 'Out of Stock', remove: () => setSelectedAvailability((current) => current.filter((entry) => entry !== value)) })),
    ...selectedTypes.map((value) => ({ key: `type-${value}`, label: productTypes.find((entry) => entry.value === value)?.label ?? value, remove: () => setSelectedTypes((current) => current.filter((entry) => entry !== value)) })),
    ...(hasPriceFilter ? [{ key: 'price', label: `${money(minPrice)}–${money(maxPrice)}`, remove: () => { setMinPrice(0); setMaxPrice(PRICE_MAX) } }] : []),
    ...(search.trim() ? [{ key: 'search', label: `Search: ${search.trim()}`, remove: () => onSearchChange('') }] : []),
  ]
  const anyFilters = chips.length > 0
  const isSearchPage = pageTitle === 'Search Results'

  const filterPanel = (
    <aside id="shop-filters" className={`shop-filter-panel ${filterDrawerOpen ? 'is-open' : ''}`} aria-label="Product filters" aria-modal={filterDrawerOpen || undefined} role={filterDrawerOpen ? 'dialog' : undefined}>
      <div className="filter-panel-header">
        <div><p className="eyebrow">Refine your browse</p><h2>Filters</h2></div>
        <button className="shop-filter-close" onClick={() => setFilterDrawerOpen(false)} aria-label="Close filters"><X size={18} /></button>
      </div>
      <fieldset className="filter-group">
        <legend>Category</legend>
        {categories.map((category) => <label className="filter-option" key={category}><input type="checkbox" checked={selectedCategories.includes(category)} onChange={() => setSelectedCategories((current) => toggleItem(current, category))} /><span>{category} Makhana</span></label>)}
      </fieldset>
      <fieldset className="filter-group">
        <legend>Price range</legend>
        <div className="price-inputs">
          <label>Min<input type="number" min={0} max={maxPrice} value={minPrice} onChange={(event) => setMinPrice(Math.max(0, Math.min(Number(event.target.value) || 0, maxPrice)))} /></label>
          <span>to</span>
          <label>Max<input type="number" min={minPrice} max={PRICE_MAX} value={maxPrice} onChange={(event) => setMaxPrice(Math.min(PRICE_MAX, Math.max(Number(event.target.value) || 0, minPrice)))} /></label>
        </div>
        <div className="range-sliders">
          <input aria-label="Minimum price range" type="range" min={0} max={PRICE_MAX} value={minPrice} onChange={(event) => setMinPrice(Math.min(Number(event.target.value), maxPrice))} />
          <input aria-label="Maximum price range" type="range" min={0} max={PRICE_MAX} value={maxPrice} onChange={(event) => setMaxPrice(Math.max(Number(event.target.value), minPrice))} />
        </div>
        <small className="filter-help">Price filters use the selected size, or the 500g price by default.</small>
      </fieldset>
      <fieldset className="filter-group">
        <legend>Weight</legend>
        {WEIGHTS.map((weight) => <label className="filter-option" key={weight}><input type="checkbox" checked={selectedWeights.includes(weight)} onChange={() => setSelectedWeights((current) => toggleItem(current, weight))} /><span>{weight}</span></label>)}
      </fieldset>
      <fieldset className="filter-group">
        <legend>Availability</legend>
        {availabilityOptions.map((option) => <label className="filter-option" key={option.value}><input type="checkbox" checked={selectedAvailability.includes(option.value)} onChange={() => setSelectedAvailability((current) => toggleItem(current, option.value))} /><span>{option.label}</span></label>)}
      </fieldset>
      <fieldset className="filter-group">
        <legend>Product type</legend>
        {productTypes.map((option) => <label className="filter-option" key={option.value}><input type="checkbox" checked={selectedTypes.includes(option.value)} onChange={() => setSelectedTypes((current) => toggleItem(current, option.value))} /><span>{option.label}</span></label>)}
      </fieldset>
      <button className="clear-filter-button" onClick={clearAllFilters}>Clear All Filters</button>
      <div className="mobile-filter-actions">
        <button type="button" className="mobile-filter-reset" onClick={() => { clearAllFilters(); setFilterDrawerOpen(false) }}>Reset</button>
        <button type="button" className="mobile-filter-apply" onClick={() => setFilterDrawerOpen(false)}>Apply Filters</button>
      </div>
    </aside>
  )

  return (
    <section className="all-products-page">
      <div className="shop-page-heading">
        <p className="eyebrow">The whole flavor shelf</p>
        {pageTitle ? <h1>{pageTitle}</h1> : <h1 className="all-products-title"><span className="all-products-title-icon" aria-hidden="true"><Leaf size={22} strokeWidth={1.8} /></span><span>All <em>Products.</em></span></h1>}
        <p>{pageDescription ?? 'Find a new favorite or come back to the one you love.'}</p>
        <SearchBar variant="page" value={search} onSearchChange={onSearchChange} onSearchSubmit={onSearchSubmit} onOpenProduct={onOpenDetails} />
      </div>
      {isSearchPage && !search.trim()
        ? <div className="search-page-prompt" role="status"><span><Search size={23} /></span><h2>Start your search</h2><p>Search products, flavors, categories, or descriptions to find your next favorite.</p></div>
        : <div className="shop-layout">
        {filterPanel}
        {filterDrawerOpen && <button className="shop-filter-scrim" onClick={() => setFilterDrawerOpen(false)} aria-label="Close filters" />}
        <div className="shop-results">
          <div className="shop-toolbar">
            <button className="mobile-filter-button" type="button" aria-expanded={filterDrawerOpen} aria-controls="shop-filters" onClick={() => setFilterDrawerOpen(true)}><SlidersHorizontal size={16} /> Filters{anyFilters ? ` (${chips.length})` : ''}</button>
            <p><b>{visibleProducts.length}</b> {visibleProducts.length === 1 ? 'product' : 'products'} <span>found</span></p>
            <label className="sort-control">Sort by
              <select value={sortMode} onChange={(event) => setSortMode(event.target.value as SortMode)}>
                <option value="featured">Featured</option>
                <option value="newest">Newest First</option>
                <option value="price-low">Price: Low to High</option>
                <option value="price-high">Price: High to Low</option>
                <option value="name">Name: A to Z</option>
                <option value="best-selling">Best Selling</option>
              </select>
              <ChevronDown size={14} />
            </label>
          </div>
          {anyFilters && <div className="selected-filter-row">
            {chips.map((chip) => <button key={chip.key} className="selected-filter-chip" onClick={chip.remove}>{chip.label}<X size={12} /></button>)}
            <button className="clear-all-inline" onClick={clearAllFilters}>Clear all</button>
          </div>}
          {visibleProducts.length === 0
            ? <div className="shop-empty-state"><span><Search size={23} /></span><h2>No matching makhana</h2><p>Try adjusting your search or clearing one of your filters.</p><button className="button button-green" onClick={clearAllFilters}>Clear all filters</button></div>
            : <>
              <div className="product-grid all-products-grid homepage-product-grid" data-product-count={Math.min(visibleCount, visibleProducts.length)}>
                {visibleProducts.slice(0, visibleCount).map((product) => (
              <ProductCard
                key={product.id}
                product={product}
                selectedWeight={cardWeights[product.id] ?? selectedWeights[0] ?? '500g'}
                wishlisted={wishlist.includes(product.id)}
                onWeightChange={(productId, weight) => setCardWeights((current) => ({ ...current, [productId]: weight }))}
                onAdd={onAdd}
                onToggleWishlist={onToggleWishlist}
                onOpenDetails={onOpenDetails}
                onBuyAt={onBuyAt}
                homepageCollection
                compactCatalog
                hideDescription
              />
                ))}
              </div>
              {visibleCount < visibleProducts.length
                ? <div ref={loadMoreSentinelRef} className="shop-load-sentinel" aria-hidden="true" />
                : <p className="shop-end-message" role="status">You’re at the end of the shelf — {visibleProducts.length} {visibleProducts.length === 1 ? 'product' : 'products'} shown.</p>}
              {isLoadingMore && <div className="shop-loading-more" role="status"><span className="shop-loading-spinner" aria-hidden="true" /> Loading more flavors…</div>}
            </>}
        </div>
      </div>}
    </section>
  )
}

type ProductDetailsPageProps = {
  product: Product
  wishlist: string[]
  onAdd: (product: Product, weight: Weight, quantity: number) => void
  onToggleWishlist: (productId: string) => void
  onOpenDetails: (productId: string) => void
  onNavigate: (path: string) => void
}

export function ProductDetailsPage({ product, wishlist, onAdd, onToggleWishlist, onOpenDetails, onNavigate }: ProductDetailsPageProps) {
  const [weight, setWeight] = useState<Weight>('500g')
  const [quantity, setQuantity] = useState(1)
  const [relatedWeights, setRelatedWeights] = useState<Record<string, Weight>>({})
  const relatedProducts = products
    .filter((entry) => entry.id !== product.id)
    .sort((a, b) => Number(b.category === product.category) - Number(a.category === product.category))
    .slice(0, 3)
  const review = getProductReviewSummary(product.id)
  const price = product.prices[weight]
  const compareAt = product.compareAt?.[weight]
  const validCompareAt = typeof compareAt === 'number' && Number.isFinite(compareAt) && compareAt > price ? compareAt : null
  const savings = validCompareAt ? validCompareAt - price : 0
  const discountPercent = validCompareAt ? Math.round((savings / validCompareAt) * 100) : 0
  const wishlisted = wishlist.includes(product.id)

  return (
    <div className="product-details-page">
      <nav className="product-breadcrumb" aria-label="Breadcrumb">
        <button onClick={() => onNavigate('/')}>Home</button><span>/</span><button onClick={() => onNavigate('/shop')}>All Products</button><span>/</span><span>{product.name}</span>
      </nav>
      <section className="product-detail-layout">
        <div className="product-detail-image" style={{ backgroundColor: product.accent }}>
          <img src={product.image} alt={product.name} />
          {product.badge && <span className="product-badge">{product.badge}</span>}
        </div>
        <div className="product-detail-copy">
          <p className="eyebrow">{product.category} Makhana · {product.flavor}</p>
          <div className="detail-title-row"><h1>{product.name}</h1><button className={`detail-wishlist-button ${wishlisted ? 'wishlisted' : ''}`} onClick={() => onToggleWishlist(product.id)} aria-pressed={wishlisted} aria-label={`${wishlisted ? 'Remove' : 'Add'} ${product.name} ${wishlisted ? 'from' : 'to'} wishlist`}><Heart size={21} fill={wishlisted ? 'currentColor' : 'none'} /></button></div>
          <div className="product-review-summary detail-review-summary">
            {review
              ? <span className="product-rating" aria-label={`${review.averageRating.toFixed(1)} out of 5 from ${review.reviewCount} reviews`}><Star size={15} fill="currentColor" /><b>{review.averageRating.toFixed(1)}</b><span>({review.reviewCount} {review.reviewCount === 1 ? 'review' : 'reviews'})</span></span>
              : <span className="product-no-reviews">No reviews yet</span>}
          </div>
          <p className="product-detail-description">{product.description}</p>
          <p className={`stock-status ${product.inStock ? 'is-in-stock' : 'is-out-of-stock'}`}><span />{product.inStock ? 'In Stock' : 'Out of Stock'}</p>
          <label className="weight-label">Choose your pouch</label>
          <div className="weight-picker detail-weight-picker">{WEIGHTS.map((size) => <button key={size} className={weight === size ? 'weight-option selected' : 'weight-option'} onClick={() => setWeight(size)}>{size}</button>)}</div>
          <div className="detail-price-row">
            <strong>{money(price)}</strong>
            {validCompareAt && <><span className="mrp-label">MRP</span><del>{money(validCompareAt)}</del><span className="product-savings">{discountPercent}% off · Save {money(savings)}</span></>}
          </div>
          <div className="detail-buy-row">
            <div className="detail-quantity"><button aria-label="Decrease quantity" disabled={quantity <= 1} onClick={() => setQuantity((current) => Math.max(1, current - 1))}><Minus size={15} /></button><span>{quantity}</span><button aria-label="Increase quantity" onClick={() => setQuantity((current) => current + 1)}><Plus size={15} /></button></div>
            <button className="button button-green" disabled={!product.inStock} onClick={() => onAdd(product, weight, quantity)}><Plus size={16} /> Add to Cart</button>
          </div>
          <div className="product-detail-promise"><Check size={15} /> Cart, delivery and checkout are shared across the store.</div>
          {(product.ingredients?.length || product.nutrition?.length) ? <div className="product-facts">
            {product.ingredients?.length ? <div><h2>Ingredients</h2><p>{product.ingredients.join(', ')}</p></div> : null}
            {product.nutrition?.length ? <div><h2>Nutritional information</h2>{product.nutrition.map((fact) => <p key={fact.label}>{fact.label}: {fact.value}</p>)}</div> : null}
          </div> : null}
        </div>
      </section>
      <section className="related-products">
        <div className="section-heading-row"><div className="section-heading"><p className="eyebrow">Keep exploring</p><h2>You may also <em>love.</em></h2></div><button className="text-link related-all-link" onClick={() => onNavigate('/shop')}>All products <ArrowRight size={15} /></button></div>
        <div className="product-grid related-grid">{relatedProducts.map((related) => <ProductCard key={related.id} product={related} selectedWeight={relatedWeights[related.id] ?? '500g'} wishlisted={wishlist.includes(related.id)} onWeightChange={(productId, selectedWeight) => setRelatedWeights((current) => ({ ...current, [productId]: selectedWeight }))} onAdd={(item, size) => onAdd(item, size, 1)} onToggleWishlist={onToggleWishlist} onOpenDetails={onOpenDetails} />)}</div>
      </section>
    </div>
  )
}
