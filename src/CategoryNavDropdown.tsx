import { useEffect, useId, useRef, useState, type KeyboardEvent } from 'react'
import { ChevronDown } from 'lucide-react'
import { products } from './products'

const categoryNames = ['Classic', 'Peri Peri', 'Masala', 'Cheese', 'Chocolate'] as const

type CategoryNavDropdownProps = {
  onNavigate: (path: string) => void
}

export function CategoryNavDropdown({ onNavigate }: CategoryNavDropdownProps) {
  const [isOpen, setIsOpen] = useState(false)
  const containerRef = useRef<HTMLDivElement>(null)
  const triggerRef = useRef<HTMLButtonElement>(null)
  const firstCategoryRef = useRef<HTMLAnchorElement>(null)
  const pointerIsInside = useRef(false)
  const suppressNextFocusOpen = useRef(false)
  const menuId = `header-category-menu-${useId().replace(/:/g, '')}`

  const closeMenu = (restoreTriggerFocus: boolean) => {
    suppressNextFocusOpen.current = true
    if (restoreTriggerFocus) {
      triggerRef.current?.focus()
    } else if (containerRef.current?.contains(document.activeElement) && document.activeElement instanceof HTMLElement) {
      document.activeElement.blur()
    }
    setIsOpen(false)
    window.requestAnimationFrame(() => { suppressNextFocusOpen.current = false })
  }

  useEffect(() => {
    if (!isOpen) return
    const handleOutsidePointerDown = (event: PointerEvent) => {
      if (event.target instanceof Node && !containerRef.current?.contains(event.target)) {
        pointerIsInside.current = false
        closeMenu(false)
      }
    }
    document.addEventListener('pointerdown', handleOutsidePointerDown)
    return () => document.removeEventListener('pointerdown', handleOutsidePointerDown)
  }, [isOpen])

  const handleKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    if (event.key === 'Escape') {
      event.preventDefault()
      closeMenu(true)
      return
    }
    if (event.target === triggerRef.current && event.key === 'ArrowDown') {
      event.preventDefault()
      setIsOpen(true)
      window.requestAnimationFrame(() => firstCategoryRef.current?.focus())
    }
  }

  return (
    <div
      ref={containerRef}
      className={`main-nav-category ${isOpen ? 'is-open' : ''}`}
      onPointerEnter={(event) => {
        if (event.pointerType === 'touch') return
        pointerIsInside.current = true
        setIsOpen(true)
      }}
      onPointerLeave={(event) => {
        if (event.pointerType === 'touch') return
        pointerIsInside.current = false
        if (!containerRef.current?.contains(document.activeElement)) setIsOpen(false)
      }}
      onBlur={(event) => {
        if (event.relatedTarget instanceof Node && event.currentTarget.contains(event.relatedTarget)) return
        if (!pointerIsInside.current) setIsOpen(false)
      }}
      onKeyDown={handleKeyDown}
    >
      <button
        ref={triggerRef}
        className="main-nav-category-trigger"
        type="button"
        aria-haspopup="true"
        aria-expanded={isOpen}
        aria-controls={menuId}
        onFocus={() => { if (!suppressNextFocusOpen.current) setIsOpen(true) }}
        onClick={(event) => {
          if (event.detail === 0 || pointerIsInside.current) {
            setIsOpen(true)
            return
          }
          setIsOpen((open) => !open)
        }}
      >
        Categories <ChevronDown size={14} aria-hidden="true" />
      </button>
      <div
        className="main-nav-category-dropdown"
        id={menuId}
        aria-label="Shop by category"
        aria-hidden={!isOpen}
      >
        <div className="main-nav-category-grid">
          {categoryNames.map((name, index) => {
            const product = products.find((entry) => entry.category === name)
            if (!product) return null
            const categoryPath = `/shop?category=${encodeURIComponent(name)}`
            return (
              <a
                ref={index === 0 ? firstCategoryRef : undefined}
                className="main-nav-category-card"
                href={categoryPath}
                key={name}
                tabIndex={isOpen ? 0 : -1}
                onClick={(event) => {
                  event.preventDefault()
                  closeMenu(true)
                  onNavigate(categoryPath)
                }}
              >
                <img src={product.image} alt="" />
                <span>{name}</span>
              </a>
            )
          })}
        </div>
      </div>
    </div>
  )
}
