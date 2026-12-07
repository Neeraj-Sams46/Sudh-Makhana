import { useEffect, useId, useRef, useState, type KeyboardEvent } from 'react'
import { LoaderCircle, Search, X } from 'lucide-react'
import { WEIGHTS } from './config'
import type { Product } from './products'
import { useStoreData } from './api/storeData'
import { searchProducts } from './productService'

type SearchBarProps = {
  variant: 'header' | 'page'
  value: string
  onSearchChange: (value: string) => void
  onSearchSubmit: (value: string) => void
  onOpenProduct: (productId: string) => void
}

const money = (amount: number) => `₹${amount.toLocaleString('en-IN')}`

export function SearchBar({ variant, value, onSearchChange, onSearchSubmit, onOpenProduct }: SearchBarProps) {
  const { products } = useStoreData()
  const [isOpen, setIsOpen] = useState(false)
  const [isLoading, setIsLoading] = useState(false)
  const [searchError, setSearchError] = useState('')
  const [results, setResults] = useState<Product[]>([])
  const [activeIndex, setActiveIndex] = useState(-1)
  const inputRef = useRef<HTMLInputElement>(null)
  const blurTimerRef = useRef<number | null>(null)
  const listId = `search-results-${useId().replace(/:/g, '')}`
  const hasQuery = value.trim().length > 0

  useEffect(() => () => {
    if (blurTimerRef.current !== null) window.clearTimeout(blurTimerRef.current)
  }, [])

  useEffect(() => {
    let active = true
    const controller = new AbortController()
    const query = value.trim().toLowerCase()
    setActiveIndex(-1)
    if (!query) {
      setResults([])
      setIsLoading(false)
      setSearchError('')
      return () => controller.abort()
    }

    setIsLoading(true)
    const timeoutId = window.setTimeout(() => {
      searchProducts(query, products, controller.signal).then((matches) => {
        if (!active) return
        setResults(matches)
        setSearchError('')
      }).catch((error: unknown) => {
        if (!active) return
        setResults([])
        setSearchError(error instanceof Error ? error.message : 'Search could not be completed.')
      }).finally(() => {
        if (active) setIsLoading(false)
      })
    }, 140)

    return () => {
      active = false
      window.clearTimeout(timeoutId)
      controller.abort()
    }
  }, [value, products])

  const openProduct = (product: Product) => {
    setIsOpen(false)
    onOpenProduct(product.id)
  }
  const handleKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    if (event.key === 'Escape') {
      setIsOpen(false)
      setActiveIndex(-1)
      return
    }
    if (event.key === 'ArrowDown' && isOpen && !isLoading && results.length) {
      event.preventDefault()
      setActiveIndex((current) => (current + 1) % results.length)
      return
    }
    if (event.key === 'ArrowUp' && isOpen && !isLoading && results.length) {
      event.preventDefault()
      setActiveIndex((current) => current <= 0 ? results.length - 1 : current - 1)
      return
    }
    if (event.key === 'Enter') {
      event.preventDefault()
      if (isOpen && !isLoading && activeIndex >= 0 && results[activeIndex]) {
        openProduct(results[activeIndex])
      } else {
        onSearchSubmit(value)
      }
    }
  }

  return (
    <div
      className={`search-widget search-widget-${variant}`}
      onBlur={(event) => {
        if (event.relatedTarget instanceof Node && event.currentTarget.contains(event.relatedTarget)) return
        if (variant === 'page') {
          blurTimerRef.current = window.setTimeout(() => {
            setIsOpen(false)
            blurTimerRef.current = null
          }, 180)
        } else {
          setIsOpen(false)
        }
      }}
    >
      <div className={`search-box search-widget-input ${variant === 'page' ? 'shop-search' : ''} ${isOpen ? 'is-open' : ''}`}>
        <Search size={variant === 'header' ? 17 : 19} aria-hidden="true" />
        <input
          ref={inputRef}
          value={value}
          onChange={(event) => { onSearchChange(event.target.value); setIsOpen(true) }}
          onFocus={() => {
            if (blurTimerRef.current !== null) {
              window.clearTimeout(blurTimerRef.current)
              blurTimerRef.current = null
            }
            setIsOpen(true)
          }}
          onKeyDown={handleKeyDown}
          placeholder={variant === 'header' ? 'Find your favorite' : 'Search products, flavors or ingredients'}
          aria-label={variant === 'header' ? 'Search products' : 'Search all products'}
          role="combobox"
          aria-autocomplete="list"
          aria-expanded={isOpen}
          aria-controls={listId}
          aria-activedescendant={activeIndex >= 0 && results[activeIndex] ? `${listId}-${results[activeIndex].id}` : undefined}
        />
        {value
          ? <button className="search-widget-clear" type="button" aria-label="Clear search" onMouseDown={(event) => event.preventDefault()} onClick={() => { onSearchChange(''); setIsOpen(true); inputRef.current?.focus() }}><X size={variant === 'header' ? 15 : 17} /></button>
          : variant === 'header' && <kbd>⌘ K</kbd>}
      </div>
      {isOpen && (
        <div className="search-widget-results" id={listId} role="listbox" aria-label="Product search suggestions">
          {!hasQuery
            ? <p className="search-widget-state"><Search size={17} /> Search by product name, flavor, category, or description.</p>
            : searchError
              ? <p className="search-widget-state" role="status">{searchError}</p>
            : isLoading
              ? <p className="search-widget-state" role="status"><LoaderCircle className="search-widget-spinner" size={17} /> Searching products…</p>
              : results.length
                ? results.map((product, index) => (
                  <button
                    className={`search-widget-result ${index === activeIndex ? 'is-active' : ''}`}
                    id={`${listId}-${product.id}`}
                    key={product.id}
                    type="button"
                    role="option"
                    aria-selected={index === activeIndex}
                    onMouseDown={(event) => event.preventDefault()}
                    onMouseEnter={() => setActiveIndex(index)}
                    onClick={() => openProduct(product)}
                  >
                    <img src={product.image} alt="" />
                    <span className="search-widget-result-copy">
                      <strong>{product.name}</strong>
                      <small>{product.category} · {WEIGHTS[0]}</small>
                    </span>
                    <span className="search-widget-result-price">{money(product.prices[WEIGHTS[0]])}</span>
                  </button>
                ))
                : <p className="search-widget-state" role="status">No products found</p>}
        </div>
      )}
    </div>
  )
}
