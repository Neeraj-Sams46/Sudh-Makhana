import { useEffect, useRef, useState, type PointerEvent as ReactPointerEvent } from 'react'
import { BadgeCheck, ChevronLeft, ChevronRight, Quote, Star } from 'lucide-react'
import type { ProductReview } from './products'

type ReviewCarouselProps = {
  reviews: ProductReview[]
  demo?: boolean
}

export function CustomerReviewCard({ review, productName, className = '', demo = false, featured = false, tilt = false }: { review: ProductReview; productName?: string; className?: string; demo?: boolean; featured?: boolean; tilt?: boolean }) {
  const initials = review.author.trim().split(/\s+/).slice(0, 2).map((part) => part.charAt(0)).join('').toUpperCase() || '?'
  const resetTilt = (element: HTMLElement) => {
    element.style.setProperty('--review-tilt-x', '0deg')
    element.style.setProperty('--review-tilt-y', '0deg')
  }
  const handlePointerMove = (event: ReactPointerEvent<HTMLElement>) => {
    if (!tilt || event.pointerType !== 'mouse') return
    const bounds = event.currentTarget.getBoundingClientRect()
    const x = (event.clientX - bounds.left) / bounds.width - 0.5
    const y = (event.clientY - bounds.top) / bounds.height - 0.5
    event.currentTarget.style.setProperty('--review-tilt-x', `${(-y * 2).toFixed(2)}deg`)
    event.currentTarget.style.setProperty('--review-tilt-y', `${(x * 2.4).toFixed(2)}deg`)
  }
  return (
    <article
      className={`review-card ${featured ? 'review-featured-card' : 'review-supporting-card'} ${className}`.trim()}
      onPointerMove={tilt ? handlePointerMove : undefined}
      onPointerLeave={tilt ? (event) => resetTilt(event.currentTarget) : undefined}
    >
      <Quote className="review-quote-icon" size={featured ? 48 : 25} aria-hidden="true" />
      <div className="review-card-profile">
        <div className="review-author">
          {review.profilePhoto
            ? <img className="review-avatar" src={review.profilePhoto} alt="" />
            : <span className="review-avatar" aria-hidden="true">{initials}</span>}
          <div className="review-author-copy">
            <b>{review.author}</b>
            {review.location && <small>{review.location}</small>}
          </div>
        </div>
        {review.date && <time className="review-date">{review.date}</time>}
      </div>
      <div className="review-stars" role="img" aria-label={`${review.rating} out of 5 stars`}>
        {Array.from({ length: 5 }, (_, starIndex) => (
          <Star key={starIndex} size={featured ? 17 : 14} fill={starIndex < review.rating ? 'currentColor' : 'none'} />
        ))}
      </div>
      {review.title && <h3 className="review-card-title">{review.title}</h3>}
      <p className="review-feedback">“{review.quote}”</p>
      <div className="review-card-footer">
        {demo
          ? <span className="review-demo-label">Demo Review</span>
          : review.verifiedPurchase === true && <span className="review-verified"><BadgeCheck size={13} />Verified purchase</span>}
        {productName && <span className="review-product-name">{productName}</span>}
      </div>
    </article>
  )
}

export function ReviewCarousel({ reviews, demo = false }: ReviewCarouselProps) {
  const sectionRef = useRef<HTMLDivElement>(null)
  const [index, setIndex] = useState(0)
  const [hovered, setHovered] = useState(false)
  const [tabVisible, setTabVisible] = useState(true)
  const [reducedMotion, setReducedMotion] = useState(false)
  const [touchStart, setTouchStart] = useState<number | null>(null)
  const [hasEntered, setHasEntered] = useState(false)

  const maxIndex = Math.max(0, reviews.length - 1)

  useEffect(() => {
    const updateTabVisibility = () => setTabVisible(document.visibilityState === 'visible')
    const motionQuery = window.matchMedia('(prefers-reduced-motion: reduce)')
    const updateReducedMotion = () => setReducedMotion(motionQuery.matches)

    updateTabVisibility()
    updateReducedMotion()
    document.addEventListener('visibilitychange', updateTabVisibility)
    motionQuery.addEventListener('change', updateReducedMotion)
    return () => {
      document.removeEventListener('visibilitychange', updateTabVisibility)
      motionQuery.removeEventListener('change', updateReducedMotion)
    }
  }, [])

  useEffect(() => {
    const carousel = sectionRef.current
    if (!carousel) return
    if (!('IntersectionObserver' in window)) {
      setHasEntered(true)
      return
    }

    const observer = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting) {
        setHasEntered(true)
        observer.disconnect()
      }
    }, { threshold: 0.15 })
    observer.observe(carousel)
    return () => observer.disconnect()
  }, [])

  useEffect(() => setIndex((current) => Math.min(current, maxIndex)), [maxIndex])

  useEffect(() => {
    if (!reviews.length || hovered || !tabVisible || reducedMotion) return
    const timer = window.setInterval(() => {
      setIndex((current) => current >= maxIndex ? 0 : current + 1)
    }, 5000)
    return () => window.clearInterval(timer)
  }, [hovered, tabVisible, reducedMotion, reviews.length, maxIndex])

  if (!reviews.length) {
    return (
      <div className="review-empty">
        <img className="review-empty-illustration" src="/hero-roasted-makhana.svg" alt="" aria-hidden="true" loading="lazy" />
        <p>No customer reviews yet.</p>
        <small>Be the first to share your experience with Sudh Makhana.</small>
      </div>
    )
  }

  const goPrevious = () => setIndex((current) => current <= 0 ? maxIndex : current - 1)
  const goNext = () => setIndex((current) => current >= maxIndex ? 0 : current + 1)

  const average = reviews.reduce((sum, review) => sum + review.rating, 0) / reviews.length
  const featuredReview = reviews[index]
  const supportingReviews = Array.from({ length: Math.min(2, reviews.length - 1) }, (_, offset) => reviews[(index + offset + 1) % reviews.length])

  return (
    <div
      className={`review-carousel${hasEntered ? ' is-visible' : ''}${reducedMotion ? ' reduced-motion' : ''}`}
      ref={sectionRef}
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      onTouchStart={(event) => setTouchStart(event.touches[0]?.clientX ?? null)}
      onTouchEnd={(event) => {
        if (touchStart === null) return
        const end = event.changedTouches[0]?.clientX ?? touchStart
        const distance = end - touchStart
        if (Math.abs(distance) > 45) distance < 0 ? goNext() : goPrevious()
        setTouchStart(null)
      }}
    >
      <div className="review-carousel-head">
        <div className="review-average" aria-label={`${demo ? 'Demo ' : ''}overall rating ${average.toFixed(1)} out of 5 from ${reviews.length} reviews`}>
          <b>{average.toFixed(1)}</b>
          <span>{reviews.length} {demo ? 'demo ' : ''}{reviews.length === 1 ? 'review' : 'reviews'}</span>
        </div>
        <div className="review-carousel-controls">
          <span className="review-slide-count" aria-live="polite">Slide {index + 1} of {maxIndex + 1}</span>
          <button type="button" onClick={goPrevious} aria-label="Previous reviews"><ChevronLeft size={19} /></button>
          <button type="button" onClick={goNext} aria-label="Next reviews"><ChevronRight size={19} /></button>
        </div>
      </div>
      <div className="review-editorial">
        <span className="review-organic-shape review-organic-shape-one" aria-hidden="true" />
        <span className="review-organic-shape review-organic-shape-two" aria-hidden="true" />
        <div className="review-featured-panel">
          {featuredReview && (
            <CustomerReviewCard
              key={`featured-${featuredReview.author}`}
              review={featuredReview}
              demo={demo}
              featured
              tilt={!reducedMotion}
            />
          )}
        </div>
        <div className="review-supporting-stack">
          {supportingReviews.map((review, reviewIndex) => (
            <CustomerReviewCard
              key={`support-${review.author}`}
              review={review}
              demo={demo}
              tilt={!reducedMotion}
              className={`review-supporting-card-${reviewIndex + 1}`}
            />
          ))}
        </div>
      </div>
      {maxIndex > 0 && (
        <div className="review-indicators" aria-label="Review slides">
          {Array.from({ length: maxIndex + 1 }, (_, indicatorIndex) => (
            <button key={indicatorIndex} type="button" className={indicatorIndex === index ? 'active' : ''} onClick={() => setIndex(indicatorIndex)} aria-label={`Show review slide ${indicatorIndex + 1}`} aria-current={indicatorIndex === index ? 'true' : undefined} />
          ))}
        </div>
      )}
    </div>
  )
}
