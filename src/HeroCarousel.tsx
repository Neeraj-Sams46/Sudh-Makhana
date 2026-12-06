import { useEffect, useRef, useState, type CSSProperties, type KeyboardEvent, type TouchEvent } from 'react'
import { ArrowLeft, ArrowRight } from 'lucide-react'
import type { HeroSlide } from './heroSlides'

type HeroCarouselProps = {
  slides: HeroSlide[]
  onNavigate: (path: string) => void
}

type HeroVisualStyle = CSSProperties & Record<'--hero-image-position' | '--hero-mobile-image-position', string>

export function HeroCarousel({ slides, onNavigate }: HeroCarouselProps) {
  const [activeIndex, setActiveIndex] = useState(0)
  const [isHovered, setIsHovered] = useState(false)
  const [isPageVisible, setIsPageVisible] = useState(() => document.visibilityState === 'visible')
  const [reducedMotion, setReducedMotion] = useState(false)
  const touchStartX = useRef<number | null>(null)

  useEffect(() => {
    const handleVisibility = () => setIsPageVisible(document.visibilityState === 'visible')
    document.addEventListener('visibilitychange', handleVisibility)
    return () => document.removeEventListener('visibilitychange', handleVisibility)
  }, [])

  useEffect(() => {
    const preference = window.matchMedia('(prefers-reduced-motion: reduce)')
    const updatePreference = () => setReducedMotion(preference.matches)
    updatePreference()
    preference.addEventListener('change', updatePreference)
    return () => preference.removeEventListener('change', updatePreference)
  }, [])

  useEffect(() => {
    if (isHovered || !isPageVisible || reducedMotion || slides.length < 2) return
    const intervalId = window.setInterval(() => {
      setActiveIndex((current) => (current + 1) % slides.length)
    }, 5000)
    return () => window.clearInterval(intervalId)
  }, [isHovered, isPageVisible, reducedMotion, slides.length])

  const moveTo = (index: number) => {
    setActiveIndex((index + slides.length) % slides.length)
  }
  const handleKeyDown = (event: KeyboardEvent<HTMLElement>) => {
    if (event.key === 'ArrowLeft') {
      event.preventDefault()
      moveTo(activeIndex - 1)
    } else if (event.key === 'ArrowRight') {
      event.preventDefault()
      moveTo(activeIndex + 1)
    }
  }
  const handleTouchStart = (event: TouchEvent<HTMLElement>) => {
    touchStartX.current = event.changedTouches[0]?.clientX ?? null
  }
  const handleTouchEnd = (event: TouchEvent<HTMLElement>) => {
    const startX = touchStartX.current
    const endX = event.changedTouches[0]?.clientX
    touchStartX.current = null
    if (startX === null || endX === undefined) return
    const distance = endX - startX
    if (Math.abs(distance) < 45) return
    moveTo(activeIndex + (distance < 0 ? 1 : -1))
  }

  return (
    <section
      className={`hero-carousel ${reducedMotion ? 'reduced-motion' : ''}`}
      aria-label="Featured Sudh Makhana collection"
      aria-roledescription="carousel"
      tabIndex={0}
      onPointerEnter={(event) => setIsHovered(event.pointerType !== 'touch')}
      onPointerLeave={() => setIsHovered(false)}
      onKeyDown={handleKeyDown}
      onTouchStart={handleTouchStart}
      onTouchEnd={handleTouchEnd}
    >
      <div className="hero-carousel-stage" aria-live="off">
        {slides.map((slide, index) => {
          const active = index === activeIndex
          const visualStyle: HeroVisualStyle = {
            backgroundImage: `url("${slide.image}")`,
            '--hero-image-position': slide.imagePosition ?? 'center 54%',
            '--hero-mobile-image-position': slide.mobileImagePosition ?? slide.imagePosition ?? 'center 54%',
          }
          const destination = slide.category
            ? `/shop?category=${encodeURIComponent(slide.category)}`
            : '/shop'
          return (
            <article
              className={`hero-carousel-slide ${active ? 'is-active' : ''}`}
              key={`${slide.eyebrow}-${index}`}
              role="group"
              aria-roledescription="slide"
              aria-label={`${index + 1} of ${slides.length}: ${slide.eyebrow}`}
              aria-hidden={!active}
            >
              <div className="hero-carousel-copy">
                <p className="eyebrow"><span /> {slide.eyebrow}</p>
                <h1>{slide.title}<br /><em>{slide.highlight}</em></h1>
                <p className="hero-carousel-description">{slide.description}</p>
                <div className="hero-carousel-actions">
                  <a
                    className="button button-green"
                    href={destination}
                    onClick={(event) => { event.preventDefault(); onNavigate(destination) }}
                    tabIndex={active ? 0 : -1}
                  >
                    Shop now <ArrowRight size={17} />
                  </a>
                  {slide.secondaryLabel && slide.secondaryPath && (
                    <a
                      className="text-link"
                      href={slide.secondaryPath}
                      onClick={(event) => { event.preventDefault(); onNavigate(slide.secondaryPath!) }}
                      tabIndex={active ? 0 : -1}
                    >
                      {slide.secondaryLabel} <ArrowRight size={15} />
                    </a>
                  )}
                </div>
                <p className="hero-carousel-note">Discover the current Sudh Makhana range</p>
              </div>
              <div
                className="hero-carousel-visual"
                role="img"
                aria-label={slide.imageAlt}
                style={visualStyle}
              />
            </article>
          )
        })}
        <div className="hero-carousel-side-arrows">
          <button type="button" aria-label="Previous slide" onClick={(event) => { moveTo(activeIndex - 1); if (event.detail > 0) event.currentTarget.blur() }}><ArrowLeft size={18} /></button>
          <button type="button" aria-label="Next slide" onClick={(event) => { moveTo(activeIndex + 1); if (event.detail > 0) event.currentTarget.blur() }}><ArrowRight size={18} /></button>
        </div>
      </div>
      <div className="hero-carousel-controls">
        <div className="hero-carousel-dots" aria-label="Choose a featured slide">
          {slides.map((slide, index) => (
            <button
              className={index === activeIndex ? 'is-active' : ''}
              key={`${slide.eyebrow}-dot`}
              type="button"
              aria-label={`Go to slide ${index + 1}: ${slide.eyebrow}`}
              aria-current={index === activeIndex ? 'true' : undefined}
              onClick={() => moveTo(index)}
            />
          ))}
        </div>
        <p className="hero-carousel-count" aria-live="polite" aria-label={`Slide ${activeIndex + 1} of ${slides.length}`}>
          <span>{String(activeIndex + 1).padStart(2, '0')}</span>
          <span aria-hidden="true"> / </span>
          <span>{String(slides.length).padStart(2, '0')}</span>
        </p>
      </div>
    </section>
  )
}
