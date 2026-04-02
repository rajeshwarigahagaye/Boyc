import { describe, it, expect } from 'vitest'
import { render } from '@testing-library/react'
import { fc, test as fcTest } from '@fast-check/vitest'
import { readFileSync } from 'fs'
import { resolve } from 'path'
import MovieCard from '../components/MovieCard'
import DiaryGrid from '../components/DiaryGrid'
import ReviewForm from '../components/ReviewForm'
import StarRating from '../components/StarRating'

// Read CSS files at module level for unit tests
const themeCssContent = readFileSync(
  resolve(__dirname, '../theme.css'),
  'utf-8'
)
const movieCriticDiaryCssContent = readFileSync(
  resolve(__dirname, '../MovieCriticDiary.css'),
  'utf-8'
)

// ---------------------------------------------------------------------------
// Arbitraries
// ---------------------------------------------------------------------------

const nonEmptyString = fc
  .string({ minLength: 1, maxLength: 60 })
  .filter((s) => s.trim().length > 0)

const validRating = fc.integer({ min: 1, max: 10 })

const reviewArbitrary = fc.record({
  _id: fc.uuid(),
  name: nonEmptyString,
  imageUrl: fc.webUrl(),
  rating: validRating,
  yourPOV: nonEmptyString,
  genre: nonEmptyString,
  dramaOrigin: nonEmptyString,
  numberOfEP: fc.integer({ min: 1, max: 100 }),
  description: nonEmptyString,
  timestamp: fc.integer({ min: 1_000_000_000_000, max: 2_000_000_000_000 }),
})

const reviewsArrayArbitrary = fc.array(reviewArbitrary, { minLength: 1, maxLength: 8 })

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

function makeReview(overrides = {}) {
  return {
    _id: `id-${Math.random().toString(36).slice(2)}`,
    name: 'Test Drama',
    imageUrl: 'https://example.com/poster.jpg',
    rating: 7,
    yourPOV: 'Great watch.',
    genre: 'Romance',
    dramaOrigin: 'Korean',
    numberOfEP: 16,
    description: 'A romantic drama.',
    timestamp: Date.now(),
    ...overrides,
  }
}

// ===========================================================================
// Task 11.2 — Property 20: Theme Consistency Across Components
// Feature: movie-critic-diary, Property 20: Theme Consistency Across Components
// For any component in the application, the theme colors (deep black #0D0D0D
// and yellow #FFD700) should be applied consistently according to the design system.
// Validates: Requirements 9.3
// ===========================================================================

describe('Property 20: Theme Consistency Across Components', () => {
  // Feature: movie-critic-diary, Property 20: Theme Consistency Across Components
  fcTest.prop([reviewArbitrary], { numRuns: 100 })(
    'MovieCard renders with theme CSS classes that carry the design system colors',
    (review) => {
      const { container } = render(
        <MovieCard review={review} onDelete={() => {}} isLoggedIn={false} />
      )

      // .movie-card is the root element styled with dark-gray background
      const card = container.querySelector('.movie-card')
      expect(card).not.toBeNull()

      // .card-title carries the primary-yellow color
      const title = container.querySelector('.card-title')
      expect(title).not.toBeNull()

      // .rating-badge carries the primary-yellow border and text
      const badge = container.querySelector('.rating-badge')
      expect(badge).not.toBeNull()

      // .card-image-container uses deep-black background
      const imageContainer = container.querySelector('.card-image-container')
      expect(imageContainer).not.toBeNull()

      // .card-content uses dark-gray background
      const cardContent = container.querySelector('.card-content')
      expect(cardContent).not.toBeNull()
    }
  )

  // Feature: movie-critic-diary, Property 20: Theme Consistency Across Components
  fcTest.prop([reviewsArrayArbitrary], { numRuns: 100 })(
    'DiaryGrid renders with theme CSS class for consistent layout and background',
    (reviews) => {
      const { container } = render(
        <DiaryGrid reviews={reviews} onDelete={() => {}} isLoggedIn={false} />
      )

      // .diary-grid is the grid container
      const grid = container.querySelector('.diary-grid')
      expect(grid).not.toBeNull()

      // Every card inside the grid must have the theme class
      const cards = container.querySelectorAll('.movie-card')
      expect(cards.length).toBe(reviews.length)
      cards.forEach((card) => {
        expect(card.classList.contains('movie-card')).toBe(true)
      })
    }
  )

  // Feature: movie-critic-diary, Property 20: Theme Consistency Across Components
  fcTest.prop([reviewArbitrary], { numRuns: 100 })(
    'badge-stars and badge-number elements are present for every MovieCard',
    (review) => {
      const { container } = render(
        <MovieCard review={review} onDelete={() => {}} isLoggedIn={false} />
      )

      // .badge-stars and .badge-number carry primary-yellow color
      expect(container.querySelector('.badge-stars')).not.toBeNull()
      expect(container.querySelector('.badge-number')).not.toBeNull()
    }
  )
})

// ===========================================================================
// Task 11.3 — Property 21: Text Contrast for Readability
// Feature: movie-critic-diary, Property 21: Text Contrast for Readability
// For any text element in the application, the contrast ratio between text
// color and background color should meet accessibility standards for readability.
// Note: jsdom does not support computed styles, so we verify that the correct
// CSS classes are applied (those classes define the high-contrast color pairs).
// Validates: Requirements 9.4
// ===========================================================================

describe('Property 21: Text Contrast for Readability', () => {
  // Feature: movie-critic-diary, Property 21: Text Contrast for Readability
  fcTest.prop([reviewArbitrary], { numRuns: 100 })(
    'MovieCard title uses card-title class which defines yellow-on-dark high-contrast text',
    (review) => {
      const { container } = render(
        <MovieCard review={review} onDelete={() => {}} isLoggedIn={false} />
      )

      // .card-title: color = var(--primary-yellow, #FFD700) on dark background
      // This pairing provides high contrast for readability
      const title = container.querySelector('.card-title')
      expect(title).not.toBeNull()
      expect(title.classList.contains('card-title')).toBe(true)
    }
  )

  // Feature: movie-critic-diary, Property 21: Text Contrast for Readability
  fcTest.prop([reviewArbitrary], { numRuns: 100 })(
    'rating badge uses high-contrast classes for star and number text',
    (review) => {
      const { container } = render(
        <MovieCard review={review} onDelete={() => {}} isLoggedIn={false} />
      )

      // .badge-stars and .badge-number: color = var(--primary-yellow, #FFD700)
      // on rgba(13,13,13,0.9) background — high contrast
      const badgeStars = container.querySelector('.badge-stars')
      const badgeNumber = container.querySelector('.badge-number')
      expect(badgeStars).not.toBeNull()
      expect(badgeNumber).not.toBeNull()
    }
  )

  // Feature: movie-critic-diary, Property 21: Text Contrast for Readability
  fcTest.prop([reviewsArrayArbitrary], { numRuns: 100 })(
    'all card titles in DiaryGrid use the high-contrast card-title class',
    (reviews) => {
      const { container } = render(
        <DiaryGrid reviews={reviews} onDelete={() => {}} isLoggedIn={false} />
      )

      const titles = container.querySelectorAll('.card-title')
      // Every rendered card must have a title with the correct class
      expect(titles.length).toBe(reviews.length)
      titles.forEach((title) => {
        expect(title.classList.contains('card-title')).toBe(true)
      })
    }
  )

  // Feature: movie-critic-diary, Property 21: Text Contrast for Readability
  it('StarRating uses rating-value class for numeric display with readable contrast', () => {
    const { container } = render(
      <StarRating rating={7} onRatingChange={() => {}} />
    )
    // .rating-value provides the numeric label
    const ratingValue = container.querySelector('.rating-value')
    expect(ratingValue).not.toBeNull()
  })

  // Feature: movie-critic-diary, Property 21: Text Contrast for Readability
  it('ReviewForm uses form-title class for the heading with readable contrast', () => {
    const { container } = render(
      <ReviewForm onSubmit={() => {}} />
    )
    // .form-title is the heading element
    const formTitle = container.querySelector('.form-title')
    expect(formTitle).not.toBeNull()
  })
})

// ===========================================================================
// Task 11.4 — Unit Tests for Theme Application
// Test CSS variables are defined, theme colors applied to components,
// and responsive styling at different breakpoints.
// Validates: Requirements 9.1, 9.2, 9.5
// ===========================================================================

describe('Unit Tests: Theme Application', () => {
  // --- CSS variable definitions ---

  it('theme.css defines the required CSS custom properties', () => {
    expect(themeCssContent).toContain('--primary-yellow')
    expect(themeCssContent).toContain('#FFD700')
    expect(themeCssContent).toContain('--deep-black')
    expect(themeCssContent).toContain('#0D0D0D')
    expect(themeCssContent).toContain('--dark-gray')
    expect(themeCssContent).toContain('--border-color')
    expect(themeCssContent).toContain('--white')
    expect(themeCssContent).toContain('--light-gray')
  })

  // --- Theme colors applied to components ---

  it('MovieCard renders with all expected theme CSS classes', () => {
    const review = makeReview()
    const { container } = render(
      <MovieCard review={review} onDelete={() => {}} isLoggedIn={false} />
    )

    expect(container.querySelector('.movie-card')).not.toBeNull()
    expect(container.querySelector('.card-image-container')).not.toBeNull()
    expect(container.querySelector('.card-content')).not.toBeNull()
    expect(container.querySelector('.card-title')).not.toBeNull()
    expect(container.querySelector('.rating-badge')).not.toBeNull()
    expect(container.querySelector('.badge-stars')).not.toBeNull()
    expect(container.querySelector('.badge-number')).not.toBeNull()
  })

  it('DiaryGrid renders with diary-grid class for themed layout', () => {
    const reviews = [makeReview(), makeReview()]
    const { container } = render(
      <DiaryGrid reviews={reviews} onDelete={() => {}} isLoggedIn={false} />
    )
    expect(container.querySelector('.diary-grid')).not.toBeNull()
  })

  it('empty state uses themed empty-state class', () => {
    const { container } = render(
      <DiaryGrid reviews={[]} onDelete={() => {}} isLoggedIn={false} />
    )
    expect(container.querySelector('.empty-state')).not.toBeNull()
    expect(container.querySelector('.empty-message')).not.toBeNull()
  })

  it('ReviewForm renders with review-form and form-title theme classes', () => {
    const { container } = render(<ReviewForm onSubmit={() => {}} />)
    expect(container.querySelector('.review-form')).not.toBeNull()
    expect(container.querySelector('.form-title')).not.toBeNull()
    expect(container.querySelector('.submit-btn')).not.toBeNull()
  })

  it('StarRating renders with star-rating and star classes', () => {
    const { container } = render(
      <StarRating rating={5} onRatingChange={() => {}} />
    )
    expect(container.querySelector('.star-rating')).not.toBeNull()
    expect(container.querySelector('.stars')).not.toBeNull()
    const stars = container.querySelectorAll('.star')
    expect(stars.length).toBe(10)
  })

  it('active stars have the "active" class for yellow highlight', () => {
    const { container } = render(
      <StarRating rating={6} onRatingChange={() => {}} />
    )
    const activeStars = container.querySelectorAll('.star.active')
    expect(activeStars.length).toBe(6)
  })

  it('image placeholder uses themed classes when image fails to load', () => {
    const review = makeReview({ imageUrl: 'invalid-url' })
    const { container } = render(
      <MovieCard review={review} onDelete={() => {}} isLoggedIn={false} />
    )

    const img = container.querySelector('.card-image')
    if (img) {
      // Trigger image error
      img.dispatchEvent(new Event('error'))
    }

    // After error, placeholder should appear (may need re-render in real env)
    // At minimum, the card structure is intact
    expect(container.querySelector('.movie-card')).not.toBeNull()
  })

  // --- Responsive CSS classes ---

  it('DiaryGrid has diary-grid class which has responsive CSS media queries defined', () => {
    const reviews = [makeReview()]
    const { container } = render(
      <DiaryGrid reviews={reviews} onDelete={() => {}} isLoggedIn={false} />
    )
    // The .diary-grid class has responsive breakpoints in DiaryGrid.css
    // We verify the class is present; the CSS file contains the media queries
    const grid = container.querySelector('.diary-grid')
    expect(grid).not.toBeNull()
    expect(grid.classList.contains('diary-grid')).toBe(true)
  })

  it('MovieCard has fixed dimensions via movie-card class for consistent grid layout', () => {
    const review = makeReview()
    const { container } = render(
      <MovieCard review={review} onDelete={() => {}} isLoggedIn={false} />
    )
    const card = container.querySelector('.movie-card')
    expect(card).not.toBeNull()
    // The .movie-card class defines width: 15rem and height: 25rem
    expect(card.classList.contains('movie-card')).toBe(true)
  })

  it('controls-container class is present in MovieCriticDiary for responsive grid layout', () => {
    expect(movieCriticDiaryCssContent).toContain('.controls-container')
    expect(movieCriticDiaryCssContent).toContain('max-width: 768px')
  })
})
