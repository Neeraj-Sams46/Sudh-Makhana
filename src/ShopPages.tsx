import { useEffect, useMemo, useRef, useState, type FormEvent as ReactFormEvent, type KeyboardEvent as ReactKeyboardEvent } from 'react'
import {
  ArrowRight, Banknote, Ban, ChevronDown, ChevronLeft, ChevronRight, Heart, History, Leaf, MapPin, Minus, Plus, Search, ShoppingBag, SlidersHorizontal, Star, Truck, X,
} from 'lucide-react'
import { BUSINESS_POLICIES, CONTACT_LINKS, DELIVERY, WEIGHTS, type Weight } from './config'
import { ProductCard } from './ProductCard'
import { getProductReviewSummary, products, type Product, type ProductCollection } from './products'
import { getAvailableProductWeights, getProductImages, getProductReviews, getProductVariantDetails } from './productService'
import { SearchBar } from './SearchBar'

type Availability = 'in-stock' | 'out-of-stock'
type SortMode = 'featured' | 'newest' | 'price-low' | 'price-high' | 'name' | 'best-selling'

const PRODUCT_LIMIT = 21
const PRODUCT_BATCH_SIZE = 10
const LOAD_MORE_DELAY_MS = 140
const RECENTLY_VIEWED_STORAGE_KEY = 'sudh-makhana-recently-viewed'
const PRODUCT_INFO_TABS = [
  { id: 'overview', label: 'Overview' },
  { id: 'specifications', label: 'Specifications' },
  { id: 'description', label: 'Description' },
  { id: 'reviews', label: 'Ratings & Reviews' },
] as const
type ProductInfoTab = (typeof PRODUCT_INFO_TABS)[number]['id']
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

function loadRecentlyViewedProductIds(): string[] {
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

  useEffect(() => {
    if (!filterDrawerOpen) return
    const rootOverflow = document.documentElement.style.overflow
    const bodyOverflow = document.body.style.overflow
    document.documentElement.style.overflow = 'hidden'
    document.body.style.overflow = 'hidden'
    return () => {
      document.documentElement.style.overflow = rootOverflow
      document.body.style.overflow = bodyOverflow
    }
  }, [filterDrawerOpen])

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
  onBuyAt: (product: Product, weight: Weight) => void
  onToggleWishlist: (productId: string) => void
  onOpenDetails: (productId: string) => void
  onNavigate: (path: string) => void
}

export function ProductDetailsPage({ product, wishlist, onAdd, onBuyAt, onToggleWishlist, onOpenDetails, onNavigate }: ProductDetailsPageProps) {
  const [weight, setWeight] = useState<Weight>(() => getAvailableProductWeights(product)[0] ?? WEIGHTS[0])
  const [quantity, setQuantity] = useState(1)
  const [selectedImageIndex, setSelectedImageIndex] = useState(0)
  const [imagePreviewOpen, setImagePreviewOpen] = useState(false)
  const [relatedWeights, setRelatedWeights] = useState<Record<string, Weight>>({})
  const [activeInfoTab, setActiveInfoTab] = useState<ProductInfoTab>('overview')
  const [recentlyViewedIds, setRecentlyViewedIds] = useState<string[]>(loadRecentlyViewedProductIds)
  const [deliveryPin, setDeliveryPin] = useState('')
  const [deliveryPinMessage, setDeliveryPinMessage] = useState('')
  const [deliveryInquiryUrl, setDeliveryInquiryUrl] = useState('')
  const infoTabRefs = useRef<Array<HTMLButtonElement | null>>([])
  const imagePreviewRef = useRef<HTMLDialogElement>(null)
  const productInfoSectionRef = useRef<HTMLElement>(null)
  const availableWeights = getAvailableProductWeights(product)
  const productImages = useMemo(() => getProductImages(product), [product.image, product.galleryImages])
  const selectedImage = productImages[selectedImageIndex] ?? product.image
  const relatedProducts = products
    .filter((entry) => entry.id !== product.id && !entry.isSample)
    .sort((a, b) => Number(b.category === product.category) - Number(a.category === product.category))
    .slice(0, 4)
  const review = getProductReviewSummary(product.id)
  const productReviews = getProductReviews(product.id)
  const productTags = product.tags?.filter(Boolean) ?? []
  const recentlyViewedProducts = recentlyViewedIds
    .filter((productId) => productId !== product.id)
    .map((productId) => products.find((entry) => entry.id === productId))
    .filter((entry): entry is Product => Boolean(entry && !entry.isSample))
    .slice(0, 4)
  const variant = getProductVariantDetails(product, weight)
  const price = variant.price
  const validCompareAt = variant.compareAt
  const savings = validCompareAt && price !== undefined ? validCompareAt - price : 0
  const discountPercent = validCompareAt ? Math.round((savings / validCompareAt) * 100) : 0
  const wishlisted = wishlist.includes(product.id)
  const maxQuantity = variant.stockCount
  const availabilityLabel = product.isSample
    ? 'Availability not verified for this sample listing'
    : variant.stockCount !== undefined
      ? variant.inStock ? `${variant.stockCount} available` : 'Out of stock'
      : price === undefined ? 'Variant not available' : variant.inStock ? 'In stock' : 'Out of stock'
  const availabilityClass = variant.inStock
    ? 'is-in-stock'
    : product.isSample || price === undefined
      ? 'is-unavailable'
      : 'is-out-of-stock'
  const specificationRows = [
    { label: 'Product code', value: product.sku },
    { label: 'Category', value: product.category },
    { label: 'Flavour', value: product.flavor },
    { label: 'Selected pack', value: weight },
    { label: 'Available pack sizes', value: availableWeights.length ? availableWeights.join(', ') : undefined },
    { label: 'Selling price', value: price === undefined ? undefined : money(price) },
    { label: 'Availability', value: availabilityLabel },
    { label: 'Net weight', value: product.netWeight },
    { label: 'Country of origin', value: product.countryOfOrigin },
    { label: 'Manufacturer', value: product.manufacturerDetails },
    { label: 'Shelf life', value: product.shelfLife },
    { label: 'Storage instructions', value: product.storageInstructions },
  ].filter((row) => row.value?.trim())
  const deliveryEstimate = BUSINESS_POLICIES.shipping.estimatedDelivery.trim()
  const serviceArea = BUSINESS_POLICIES.shipping.serviceArea.trim()
  const deliveryDetails = [
    serviceArea && `Service area: ${serviceArea}`,
    deliveryEstimate && `Estimated delivery: ${deliveryEstimate}`,
  ].filter((detail): detail is string => Boolean(detail)).join(' · ')

  useEffect(() => {
    setSelectedImageIndex(0)
    setWeight(getAvailableProductWeights(product)[0] ?? WEIGHTS[0])
    setQuantity(1)
    setImagePreviewOpen(false)
    setActiveInfoTab('overview')
    setDeliveryPin('')
    setDeliveryPinMessage('')
    setDeliveryInquiryUrl('')
  }, [product.id])

  useEffect(() => {
    if (productImages.length < 2 || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return

    const intervalId = window.setInterval(() => {
      setSelectedImageIndex((current) => (current + 1) % productImages.length)
    }, 4500)

    return () => window.clearInterval(intervalId)
  }, [productImages.length])

  useEffect(() => {
    const nextIds = [product.id, ...loadRecentlyViewedProductIds().filter((productId) => productId !== product.id)].slice(0, 8)
    setRecentlyViewedIds(nextIds)
    try {
      localStorage.setItem(RECENTLY_VIEWED_STORAGE_KEY, JSON.stringify(nextIds))
    } catch {
      setRecentlyViewedIds(loadRecentlyViewedProductIds())
    }
  }, [product.id])

  useEffect(() => {
    const dialog = imagePreviewRef.current
    if (!dialog) return
    if (imagePreviewOpen && !dialog.open) dialog.showModal()
    if (!imagePreviewOpen && dialog.open) dialog.close()
  }, [imagePreviewOpen])

  const changeWeight = (nextWeight: Weight) => {
    setWeight(nextWeight)
    setQuantity(1)
  }
  const changePreviewImage = (direction: -1 | 1) => {
    setSelectedImageIndex((current) => (current + direction + productImages.length) % productImages.length)
  }
  const checkDeliveryPin = (event: ReactFormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (!/^[1-9]\d{5}$/.test(deliveryPin)) {
      setDeliveryInquiryUrl('')
      setDeliveryPinMessage('Enter a valid 6-digit PIN code.')
      return
    }

    const message = `Hi Sudh Makhana, please confirm delivery availability for PIN ${deliveryPin} for ${product.name} (${weight}).`
    const inquiryUrl = `${CONTACT_LINKS.whatsapp}?text=${encodeURIComponent(message)}`
    setDeliveryInquiryUrl(inquiryUrl)
    setDeliveryPinMessage(`PIN ${deliveryPin} format is valid. Please confirm delivery serviceability with Sudh Makhana.`)
    window.open(inquiryUrl, '_blank', 'noopener,noreferrer')
  }
  const handleInfoTabKeyDown = (event: ReactKeyboardEvent<HTMLButtonElement>, currentIndex: number) => {
    let nextIndex: number | undefined
    if (event.key === 'ArrowRight') nextIndex = (currentIndex + 1) % PRODUCT_INFO_TABS.length
    if (event.key === 'ArrowLeft') nextIndex = (currentIndex - 1 + PRODUCT_INFO_TABS.length) % PRODUCT_INFO_TABS.length
    if (event.key === 'Home') nextIndex = 0
    if (event.key === 'End') nextIndex = PRODUCT_INFO_TABS.length - 1
    if (nextIndex === undefined) return
    event.preventDefault()
    const nextTab = PRODUCT_INFO_TABS[nextIndex]
    setActiveInfoTab(nextTab.id)
    infoTabRefs.current[nextIndex]?.focus()
  }
  const openReviews = () => {
    setActiveInfoTab('reviews')
    productInfoSectionRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' })
  }

  return (
    <div className="product-details-page">
      <nav className="product-breadcrumb" aria-label="Breadcrumb">
        <button onClick={() => onNavigate('/')}>Home</button><span>/</span><button onClick={() => onNavigate('/shop')}>All Products</button><span>/</span><span aria-current="page">Product details</span>
      </nav>
      <section className="product-detail-layout">
        <div className={`product-detail-gallery ${productImages.length > 0 ? 'has-thumbnails' : ''}`} aria-label="Product images">
          <div className="product-detail-image" style={{ backgroundColor: product.accent }}>
            <button type="button" className="product-detail-image-trigger" onClick={() => setImagePreviewOpen(true)} aria-label={`View larger image of ${product.name}`}>
              <img key={selectedImage} src={selectedImage} alt={`${product.name} product image ${selectedImageIndex + 1}`} />
              <span className="product-image-zoom-hint"><Search size={15} /> View image</span>
            </button>
            {product.badge && <span className="product-badge">{product.badge}</span>}
          </div>
          {productImages.length > 0 && <div className="product-detail-thumbnails">
            {productImages.map((image, index) => <button
              key={image}
              type="button"
              className={index === selectedImageIndex ? 'is-selected' : ''}
              aria-label={`View product image ${index + 1}`}
              aria-pressed={index === selectedImageIndex}
              onClick={() => setSelectedImageIndex(index)}
            ><img src={image} alt="" /></button>)}
          </div>}
        </div>
        <div className="product-detail-copy">
          <div className="detail-title-row"><div><p className="product-category detail-category">{product.category} makhana · {product.flavor}</p><h1>{product.name}</h1></div><button className={`detail-wishlist-button ${wishlisted ? 'wishlisted' : ''}`} onClick={() => onToggleWishlist(product.id)} aria-pressed={wishlisted} aria-label={`${wishlisted ? 'Remove' : 'Add'} ${product.name} ${wishlisted ? 'from' : 'to'} wishlist`}><Heart size={17} fill={wishlisted ? 'currentColor' : 'none'} /></button></div>
          <button type="button" className="product-review-summary detail-review-summary detail-review-link" onClick={openReviews} aria-label={review ? `View ${review.reviewCount} customer reviews` : 'View ratings and reviews'}>
            {review
              ? <span className="product-rating" aria-label={`${review.averageRating.toFixed(1)} out of 5 from ${review.reviewCount} reviews`}><Star size={15} fill="currentColor" /><b>{review.averageRating.toFixed(1)}</b><span>({review.reviewCount} {review.reviewCount === 1 ? 'review' : 'reviews'})</span></span>
              : <span className="product-no-reviews">No reviews yet · View ratings &amp; reviews</span>}
          </button>
          <div className="detail-price-row">
            <strong>{price === undefined ? 'Price not available' : money(price)}</strong>
            {validCompareAt && <span className="product-detail-discount">↓{discountPercent}%</span>}
            {validCompareAt && <del>{money(validCompareAt)}</del>}
          </div>
          {availableWeights.length > 0
            ? <><div className="detail-weight-heading">
                <span className="weight-label">Choose your pouch</span>
                <p className={`stock-status ${availabilityClass}`}><span aria-hidden="true" />{availabilityLabel}</p>
              </div>
              <div className="weight-picker detail-weight-picker">{availableWeights.map((size) => <button key={size} aria-pressed={weight === size} className={weight === size ? 'weight-option selected' : 'weight-option'} onClick={() => changeWeight(size)}>{size}</button>)}</div></>
            : <><div className="detail-weight-heading">
                <span className="weight-label">Availability</span>
                <p className={`stock-status ${availabilityClass}`}><span aria-hidden="true" />{availabilityLabel}</p>
              </div>
              <p className="product-data-unavailable">Weight pricing is not available for this sample listing.</p></>}
          <div className="detail-buy-row">
            <div className="detail-quantity"><button aria-label="Decrease quantity" disabled={quantity <= 1} onClick={() => setQuantity((current) => Math.max(1, current - 1))}><Minus size={15} /></button><span aria-live="polite">{quantity}</span><button aria-label="Increase quantity" disabled={!variant.inStock || (maxQuantity !== undefined && quantity >= maxQuantity)} onClick={() => setQuantity((current) => maxQuantity === undefined ? current + 1 : Math.min(maxQuantity, current + 1))}><Plus size={15} /></button></div>
            <button className="button button-green" disabled={!variant.inStock} onClick={() => onAdd(product, weight, quantity)}><Plus size={16} /> Add to Cart</button>
            <button className="button product-detail-buy-now" disabled={!variant.inStock} onClick={() => onBuyAt(product, weight)}><ShoppingBag size={16} /> Buy Now</button>
          </div>
          <div className="product-detail-trust-row" aria-label="Store and purchase information">
            <div className="product-detail-trust-badge product-detail-brand-badge"><img src="/sudh-makhana-logo.svg" alt="" /><span>Sudh Makhana</span></div>
            <div className="product-detail-trust-badge"><Banknote size={16} aria-hidden="true" /><span>Cash on Delivery</span></div>
            <div className="product-detail-trust-badge is-no-return"><Ban size={16} aria-hidden="true" /><span>No returns</span></div>
          </div>
          <div className="product-detail-delivery">
            <div className="product-detail-delivery-summary">
              <Truck size={18} aria-hidden="true" />
              <strong>Delivery information</strong>
              <p>₹{DELIVERY.fee} below {money(DELIVERY.freeAbove)} · Free at {money(DELIVERY.freeAbove)}+</p>
            </div>
            {deliveryDetails && <small>{deliveryDetails}</small>}
          </div>
          <div className="product-detail-pin-checker">
            <label htmlFor={`delivery-pin-${product.id}`}>Check delivery availability</label>
            <form onSubmit={checkDeliveryPin}>
              <MapPin size={16} aria-hidden="true" />
              <input
                id={`delivery-pin-${product.id}`}
                type="text"
                inputMode="numeric"
                autoComplete="postal-code"
                maxLength={6}
                value={deliveryPin}
                onChange={(event) => {
                  setDeliveryPin(event.target.value.replace(/\D/g, '').slice(0, 6))
                  setDeliveryPinMessage('')
                  setDeliveryInquiryUrl('')
                }}
                placeholder="Enter 6-digit PIN"
                aria-label="6-digit delivery PIN code"
                aria-describedby={`delivery-pin-feedback-${product.id}`}
              />
              <button type="submit">Check</button>
            </form>
            <p id={`delivery-pin-feedback-${product.id}`} className={`product-detail-pin-feedback ${deliveryPinMessage.startsWith('Enter') ? 'is-error' : ''}`} role="status" aria-live="polite">
              {deliveryPinMessage || 'Online serviceability lookup is not configured; ask us to confirm your PIN.'}
            </p>
            {deliveryInquiryUrl && <a className="product-detail-pin-whatsapp" href={deliveryInquiryUrl} target="_blank" rel="noopener noreferrer">Open WhatsApp enquiry</a>}
          </div>
        </div>
      </section>
      <section ref={productInfoSectionRef} id="product-information" className="product-info-section" aria-label={`${product.name} information`}>
        <div className="product-info-tab-list" role="tablist" aria-label="Product information">
          {PRODUCT_INFO_TABS.map((tab, index) => <button
            key={tab.id}
            id={`product-tab-${tab.id}`}
            ref={(element) => { infoTabRefs.current[index] = element }}
            type="button"
            role="tab"
            aria-selected={activeInfoTab === tab.id}
            aria-controls={`product-panel-${tab.id}`}
            tabIndex={activeInfoTab === tab.id ? 0 : -1}
            className={activeInfoTab === tab.id ? 'is-active' : ''}
            onClick={() => setActiveInfoTab(tab.id)}
            onKeyDown={(event) => handleInfoTabKeyDown(event, index)}
          >{tab.label}</button>)}
        </div>
        <div id="product-panel-overview" className="product-info-panel" role="tabpanel" aria-labelledby="product-tab-overview" hidden={activeInfoTab !== 'overview'} tabIndex={0}>
          <h2>{product.name} overview</h2>
          <p>{product.description.trim() || 'Overview not available.'}</p>
          {productTags.length > 0 && <ul className="product-info-highlights">{productTags.map((tag) => <li key={tag}>{tag}</li>)}</ul>}
          <dl className="product-detail-specs product-overview-specs">
            <div><dt>Category</dt><dd>{product.category}</dd></div>
            <div><dt>Flavour</dt><dd>{product.flavor}</dd></div>
            <div><dt>Pack sizes</dt><dd>{availableWeights.length ? availableWeights.join(' · ') : 'Not available'}</dd></div>
            <div><dt>Selected pack status</dt><dd className={variant.inStock ? 'is-available' : 'is-unavailable'}>{availabilityLabel}</dd></div>
          </dl>
        </div>
        <div id="product-panel-specifications" className="product-info-panel" role="tabpanel" aria-labelledby="product-tab-specifications" hidden={activeInfoTab !== 'specifications'} tabIndex={0}>
          <h2>Specifications</h2>
          {specificationRows.length
            ? <dl className="product-detail-specs">{specificationRows.map((row) => <div key={row.label}><dt>{row.label}</dt><dd>{row.value}</dd></div>)}</dl>
            : <p className="product-data-unavailable">Product specifications are not available.</p>}
        </div>
        <div id="product-panel-description" className="product-info-panel" role="tabpanel" aria-labelledby="product-tab-description" hidden={activeInfoTab !== 'description'} tabIndex={0}>
          <h2>Description</h2>
          <p>{product.description.trim() || 'Description not available.'}</p>
          {product.fullDescription?.trim() && product.fullDescription.trim() !== product.description.trim() && <p>{product.fullDescription.trim()}</p>}
          <dl className="product-detail-specs product-description-specs">
            <div><dt>Product</dt><dd>{product.name}</dd></div>
            <div><dt>Flavour</dt><dd>{product.flavor}</dd></div>
            <div><dt>Available packs</dt><dd>{availableWeights.length ? availableWeights.join(' · ') : 'Not available'}</dd></div>
          </dl>
        </div>
        <div id="product-panel-reviews" className="product-info-panel" role="tabpanel" aria-labelledby="product-tab-reviews" hidden={activeInfoTab !== 'reviews'} tabIndex={0}>
          <h2>Ratings &amp; Reviews</h2>
          {review && <p className="product-review-total"><Star size={16} fill="currentColor" /> {review.averageRating.toFixed(1)} out of 5 · {review.reviewCount} {review.reviewCount === 1 ? 'review' : 'reviews'}</p>}
          {productReviews.length
            ? <div className="product-review-list">{productReviews.map((customerReview, index) => <article className="product-review-card" key={`${customerReview.productId}-${customerReview.author}-${customerReview.date ?? index}`}>
              <div className="product-review-author">
                {customerReview.profilePhoto ? <img src={customerReview.profilePhoto} alt="" /> : <span aria-hidden="true">{customerReview.author.trim().slice(0, 1).toUpperCase()}</span>}
                <div><strong>{customerReview.author}</strong>{customerReview.location && <small>{customerReview.location}</small>}</div>
                {customerReview.verifiedPurchase && <small className="product-review-verified">Verified purchase</small>}
              </div>
              <div className="product-review-stars" aria-label={`${customerReview.rating} out of 5 stars`}>{Array.from({ length: 5 }, (_, index) => <Star key={index} size={14} fill={index < customerReview.rating ? 'currentColor' : 'none'} />)}</div>
              {customerReview.title && <h3>{customerReview.title}</h3>}
              <p>{customerReview.quote}</p>
              {customerReview.date && <small>{customerReview.date}</small>}
              {customerReview.images?.length ? <div className="product-review-images">{customerReview.images.map((image, imageIndex) => <img src={image} alt={`${customerReview.author}'s review image ${imageIndex + 1}`} key={image} />)}</div> : null}
            </article>)}</div>
            : <div className="product-review-empty">
              <span className="product-review-empty-icon"><Star size={20} /></span>
              <div><strong>No customer reviews yet</strong><p>Ratings and customer feedback for {product.name} will appear here when available.</p></div>
              <span className="product-review-empty-count">0 reviews</span>
            </div>}
        </div>
      </section>
      <section className="related-products">
        <div className="section-heading-row product-detail-section-heading-row">
          <div className="section-heading">
            <p className="eyebrow">Keep exploring</p>
            <h2><Heart className="product-detail-heading-icon" size={18} aria-hidden="true" />You may also <em>love.</em></h2>
            <p className="product-detail-section-description">Explore more flavors from the Sudh Makhana collection.</p>
          </div>
          <button className="text-link related-all-link" onClick={() => onNavigate('/shop')}><span>All products</span><ArrowRight size={15} /></button>
        </div>
        <div className="product-grid related-grid homepage-product-grid product-detail-recommendation-grid">{relatedProducts.map((related) => <ProductCard key={related.id} product={related} selectedWeight={relatedWeights[related.id] ?? '500g'} wishlisted={wishlist.includes(related.id)} onWeightChange={(productId, selectedWeight) => setRelatedWeights((current) => ({ ...current, [productId]: selectedWeight }))} onAdd={(item, size) => onAdd(item, size, 1)} onToggleWishlist={onToggleWishlist} onOpenDetails={onOpenDetails} onBuyAt={onBuyAt} allowAlternateImage={false} homepageCollection />)}</div>
      </section>
      <section className="related-products recently-viewed-products">
        <div className="section-heading-row product-detail-section-heading-row">
          <div className="section-heading">
            <p className="eyebrow">Your browsing history</p>
            <h2><History className="product-detail-heading-icon" size={18} aria-hidden="true" />Recently viewed <em>products.</em></h2>
            <p className="product-detail-section-description">Find products you opened recently and keep exploring.</p>
          </div>
        </div>
        {recentlyViewedProducts.length
          ? <div className="product-grid related-grid homepage-product-grid product-detail-recommendation-grid">{recentlyViewedProducts.map((recent) => <ProductCard key={recent.id} product={recent} selectedWeight={relatedWeights[recent.id] ?? '500g'} wishlisted={wishlist.includes(recent.id)} onWeightChange={(productId, selectedWeight) => setRelatedWeights((current) => ({ ...current, [productId]: selectedWeight }))} onAdd={(item, size) => onAdd(item, size, 1)} onToggleWishlist={onToggleWishlist} onOpenDetails={onOpenDetails} onBuyAt={onBuyAt} allowAlternateImage={false} homepageCollection />)}</div>
          : <p className="recently-viewed-empty">Products you view next will appear here.</p>}
      </section>
      <div className="mobile-sticky-purchase" role="group" aria-label="Quick product purchase">
        <button type="button" className="mobile-sticky-add" disabled={!variant.inStock} onClick={() => onAdd(product, weight, quantity)}>
          <Plus size={18} strokeWidth={2.2} /><span>Add to Cart</span>
        </button>
        <button type="button" className="mobile-sticky-buy" disabled={!variant.inStock} onClick={() => onBuyAt(product, weight)} aria-label={price === undefined ? `Buy ${product.name}, price unavailable` : `Buy ${product.name}, ${weight}, for ${money(price)}`}>
          <ShoppingBag size={18} />
          <span className="mobile-sticky-buy-copy">
            {validCompareAt && <del>{money(validCompareAt)}</del>}
            <strong>{price === undefined ? 'Price unavailable' : `Buy At ${money(price)}`}</strong>
          </span>
        </button>
      </div>
      <dialog ref={imagePreviewRef} className="product-image-preview" aria-label={`${product.name} image preview`} onClose={() => setImagePreviewOpen(false)} onCancel={(event) => { event.preventDefault(); setImagePreviewOpen(false) }} onKeyDown={(event) => { if (event.key === 'Escape') { event.preventDefault(); setImagePreviewOpen(false) } }} onClick={(event) => { if (event.target === event.currentTarget) setImagePreviewOpen(false) }}>
        <button type="button" className="product-image-preview-close" onClick={() => setImagePreviewOpen(false)} aria-label="Close image preview"><X size={20} /></button>
        {productImages.length > 1 && <button type="button" className="product-image-preview-nav is-previous" onClick={() => changePreviewImage(-1)} aria-label="Previous product image"><ChevronLeft size={24} /></button>}
        <img src={selectedImage} alt={`${product.name} enlarged product image ${selectedImageIndex + 1}`} />
        {productImages.length > 1 && <button type="button" className="product-image-preview-nav is-next" onClick={() => changePreviewImage(1)} aria-label="Next product image"><ChevronRight size={24} /></button>}
      </dialog>
    </div>
  )
}
