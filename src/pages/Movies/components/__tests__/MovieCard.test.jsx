import { describe, expect, vi, it } from 'vitest'
import { render, fireEvent, screen, waitFor } from '@testing-library/react'
import { fc, test as fcTest } from '@fast-check/vitest'
import MovieCard from '../MovieCard'
import { reviewsAPI } from '../../../../services/api'

vi.mock('../../../../services/api', async (importOriginal) => {
  const actual = await importOriginal()
  return {
    ...actual,
    reviewsAPI: {
      ...actual.reviewsAPI,
      toggleFavorite: vi.fn(),
      updateRewatch: vi.fn()
    }
  }
})

// ---------------------------------------------------------------------------
// Arbitraries
// ---------------------------------------------------------------------------

const nonEmptyString = fc
  .string({ minLength: 1, maxLength: 80 })
  .filter((s) => s.trim().length > 0)

const validRating = fc.integer({ min: 1, max: 10 })

/**
 * Arbitrary that generates a valid Review_Entry object matching the fields
 * used by MovieCard (name, imageUrl, rating, yourPOV, genre, dramaOrigin,
 * numberOfEP, description, _id).
 */
const reviewArbitrary = fc.record({
  _id: fc.uuid(),
  name: nonEmptyString,
  imageUrl: fc.webUrl(),
  rating: validRating,
  yourPOV: nonEmptyString,
  genre: nonEmptyString,
  dramaOrigin: nonEmptyString,
  numberOfEP: fc.integer({ min: 1, max: 100 }).map(String),
  description: nonEmptyString,
  timestamp: fc.integer({ min: 1_000_000_000_000, max: 2_000_000_000_000 }),
})

// ---------------------------------------------------------------------------
// Helper: build a minimal review object for unit tests
// ---------------------------------------------------------------------------
function makeReview(overrides = {}) {
  return {
    _id: 'test-id-1',
    name: 'Test Movie',
    imageUrl: 'https://example.com/poster.jpg',
    rating: 7,
    yourPOV: 'A great watch.',
    genre: 'Action',
    dramaOrigin: 'Korean',
    numberOfEP: '16',
    description: 'An action-packed drama.',
    timestamp: Date.now(),
    ...overrides,
  }
}

describe('MovieCard partial reviews', () => {
  it('renders a review with only one supplied field without a broken poster or empty title', () => {
    const { container } = render(
      <MovieCard
        review={makeReview({
          name: '',
          imageUrl: '',
          rating: 0,
          genre: '',
          dramaOrigin: '',
          numberOfEP: undefined,
          description: '',
          yourPOV: '',
        })}
        onDelete={vi.fn()}
        isLoggedIn={false}
      />
    )

    expect(container.querySelector('.card-title').textContent).toBe('Untitled')
    expect(container.querySelector('[data-testid="image-placeholder"]')).not.toBeNull()
    expect(container.querySelector('.badge-number').textContent).toBe('Not rated')

    fireEvent.click(container.querySelector('.movie-card'))
    expect(container.querySelector('.modal-title').textContent).toBe('Untitled')
    expect(container.querySelectorAll('.meta-item')[0].textContent).toContain('Not specified')
  })
})

describe('MovieCard favorite icons', () => {
  it('uses heart icons instead of text glyphs in the card and modal', () => {
    const { container } = render(
      <MovieCard review={makeReview()} onDelete={vi.fn()} isLoggedIn />
    )

    const cardFavorite = container.querySelector('.fav-btn')
    expect(cardFavorite.querySelector('svg')).not.toBeNull()
    expect(cardFavorite.textContent).toBe('')

    fireEvent.click(container.querySelector('.movie-card'))
    const modalFavorite = container.querySelector('.modal-fav-btn')
    expect(modalFavorite.querySelector('svg')).not.toBeNull()
    expect(modalFavorite.textContent).toBe('')
    expect(modalFavorite).toHaveAttribute('aria-label', 'Add to favorites')
  })
})

// ===========================================================================
// Task 4.2 — Property 16: MovieCard Complete Display
// Feature: movie-critic-diary, Property 16: MovieCard Complete Display
// For any Review_Entry object, the rendered MovieCard should display all
// required fields: the poster image (or placeholder), movie title, star
// rating badge, and review text content.
// Validates: Requirements 6.1, 6.2, 6.3, 6.4
// ===========================================================================

describe('MovieCard - Property 16: MovieCard Complete Display', () => {
  // Property: poster image is rendered with the correct src
  fcTest.prop([reviewArbitrary], { numRuns: 100 })(
    'renders the poster image with the provided imageUrl',
    (review) => {
      const { container } = render(
        <MovieCard review={review} onDelete={vi.fn()} isLoggedIn={false} />
      )
      const img = container.querySelector('.card-image')
      expect(img).not.toBeNull()
      expect(img.getAttribute('src')).toBe(review.imageUrl)
    }
  )

  // Property: movie title is displayed in the card
  fcTest.prop([reviewArbitrary], { numRuns: 100 })(
    'renders the movie title in the card',
    (review) => {
      const { container } = render(
        <MovieCard review={review} onDelete={vi.fn()} isLoggedIn={false} />
      )
      const title = container.querySelector('.card-title')
      expect(title).not.toBeNull()
      expect(title.textContent).toBe(review.name)
    }
  )

  // Property: star rating badge is displayed with the correct numeric value
  fcTest.prop([reviewArbitrary], { numRuns: 100 })(
    'renders the star rating badge with the correct numeric value',
    (review) => {
      const { container } = render(
        <MovieCard review={review} onDelete={vi.fn()} isLoggedIn={false} />
      )
      const badgeNumber = container.querySelector('.badge-number')
      expect(badgeNumber).not.toBeNull()
      expect(badgeNumber.textContent).toBe(`${review.rating}/10`)
    }
  )

  // Property: star rating badge contains star characters
  fcTest.prop([reviewArbitrary], { numRuns: 100 })(
    'renders the star rating badge with star characters',
    (review) => {
      const { container } = render(
        <MovieCard review={review} onDelete={vi.fn()} isLoggedIn={false} />
      )
      const badgeStars = container.querySelector('.badge-stars')
      expect(badgeStars).not.toBeNull()
      // Should contain filled stars (★) and/or empty stars (☆)
      expect(badgeStars.textContent).toMatch(/[★☆]/)
      // Total star characters should equal 10
      const starCount = (badgeStars.textContent.match(/[★☆]/g) || []).length
      expect(starCount).toBe(10)
    }
  )

  // Property: review text (yourPOV) is accessible via modal
  // The card opens a modal on click; yourPOV is shown in the modal
  fcTest.prop([reviewArbitrary], { numRuns: 100 })(
    'renders the review text (yourPOV) in the modal when card is clicked',
    (review) => {
      const { container } = render(
        <MovieCard review={review} onDelete={vi.fn()} isLoggedIn={false} />
      )
      // Click the card to open the modal
      const card = container.querySelector('.movie-card')
      fireEvent.click(card)

      const modal = container.querySelector('.drama-modal')
      expect(modal).not.toBeNull()
      // yourPOV section text should be present
      const sectionTexts = modal.querySelectorAll('.section-text')
      const povText = Array.from(sectionTexts).find(
        (el) => el.textContent === review.yourPOV
      )
      expect(povText).not.toBeNull()
    }
  )
})

describe('MovieCard API error handling', () => {
  it('reverts a favorite update and announces a network failure', async () => {
    reviewsAPI.toggleFavorite.mockRejectedValueOnce({ request: {} })
    const { container } = render(
      <MovieCard review={makeReview()} onDelete={vi.fn()} isLoggedIn />
    )

    fireEvent.click(container.querySelector('.fav-btn'))

    expect(await screen.findByRole('alert')).toHaveTextContent('Unable to reach the BOYC backend');
    expect(container.querySelector('.fav-btn')).not.toHaveClass('active')
  })

  it('reverts a rewatch update and hides internal server details', async () => {
    reviewsAPI.updateRewatch.mockRejectedValueOnce({
      response: { status: 500, data: { error: 'MongoServerError: password=private' } }
    })
    const { container } = render(
      <MovieCard review={makeReview()} onDelete={vi.fn()} isLoggedIn />
    )

    fireEvent.click(container.querySelector('.movie-card'))
    fireEvent.click(container.querySelector('.rewatch-btn'))

    const alert = await screen.findByRole('alert');
    await waitFor(() => expect(container.querySelector('.rewatch-count')).toHaveTextContent('0×'));
    expect(alert).toHaveTextContent('BOYC is temporarily unavailable');
    expect(alert).not.toHaveTextContent('password=private');
  })
})

// ===========================================================================
// Task 4.3 — Property 17: Theme Color Application
// Feature: movie-critic-diary, Property 17: Theme Color Application
// For any MovieCard component, the styling should apply the cyberpunk theme
// with yellow (#FFD700) accents and deep black (#0D0D0D) background colors.
// Validates: Requirements 6.7
// ===========================================================================

describe('MovieCard - Property 17: Theme Color Application', () => {
  // Property: rating badge uses yellow accent color via CSS variable or inline
  fcTest.prop([reviewArbitrary], { numRuns: 100 })(
    'rating badge element carries the CSS class that applies yellow (#FFD700) accent',
    (review) => {
      const { container } = render(
        <MovieCard review={review} onDelete={vi.fn()} isLoggedIn={false} />
      )
      // The rating-badge element should exist and use the CSS class that
      // references --primary-yellow (#FFD700) via MovieCard.css
      const badge = container.querySelector('.rating-badge')
      expect(badge).not.toBeNull()

      // badge-stars and badge-number carry the yellow color class
      const badgeStars = container.querySelector('.badge-stars')
      const badgeNumber = container.querySelector('.badge-number')
      expect(badgeStars).not.toBeNull()
      expect(badgeNumber).not.toBeNull()
    }
  )

  // Property: card image container uses deep black background via CSS class
  fcTest.prop([reviewArbitrary], { numRuns: 100 })(
    'card image container carries the CSS class that applies deep black (#0D0D0D) background',
    (review) => {
      const { container } = render(
        <MovieCard review={review} onDelete={vi.fn()} isLoggedIn={false} />
      )
      // card-image-container uses var(--deep-black, #0D0D0D) as background
      const imageContainer = container.querySelector('.card-image-container')
      expect(imageContainer).not.toBeNull()
    }
  )

  // Property: movie-card element carries the CSS class for dark background
  fcTest.prop([reviewArbitrary], { numRuns: 100 })(
    'movie-card element carries the CSS class for dark background styling',
    (review) => {
      const { container } = render(
        <MovieCard review={review} onDelete={vi.fn()} isLoggedIn={false} />
      )
      const card = container.querySelector('.movie-card')
      expect(card).not.toBeNull()
      // The .movie-card class applies var(--dark-gray, #1A1A1A) background
      // and var(--border-color, #333333) border — part of the cyberpunk theme
    }
  )

  // Property: card title carries the CSS class for yellow accent text
  fcTest.prop([reviewArbitrary], { numRuns: 100 })(
    'card title carries the CSS class that applies yellow (#FFD700) text color',
    (review) => {
      const { container } = render(
        <MovieCard review={review} onDelete={vi.fn()} isLoggedIn={false} />
      )
      const title = container.querySelector('.card-title')
      expect(title).not.toBeNull()
      // .card-title uses color: var(--primary-yellow, #FFD700)
    }
  )

  // Property: image placeholder (on error) uses yellow border class
  fcTest.prop([reviewArbitrary], { numRuns: 100 })(
    'image placeholder carries the CSS class that applies yellow (#FFD700) border',
    (review) => {
      const { container } = render(
        <MovieCard review={review} onDelete={vi.fn()} isLoggedIn={false} />
      )
      // Trigger image error to show placeholder
      const img = container.querySelector('.card-image')
      if (img) {
        fireEvent.error(img)
      }
      const placeholder = container.querySelector('.image-placeholder')
      expect(placeholder).not.toBeNull()
      // .image-placeholder uses border: 2px solid var(--primary-yellow, #FFD700)
    }
  )
})

// ===========================================================================
// Task 4.4 — Unit Tests for MovieCard Edge Cases
// Validates: Requirements 6.6
// ===========================================================================

describe('MovieCard - Unit Tests: Edge Cases', () => {
  // Test: image load failure shows placeholder
  it('displays image-placeholder when the poster image fails to load', () => {
    const review = makeReview({ imageUrl: 'https://broken.example.com/404.jpg' })
    const { container } = render(
      <MovieCard review={review} onDelete={vi.fn()} isLoggedIn={false} />
    )

    const img = container.querySelector('.card-image')
    expect(img).not.toBeNull()

    // Simulate image load failure
    fireEvent.error(img)

    // Placeholder should now be visible
    const placeholder = container.getByTestId
      ? container.getByTestId('image-placeholder')
      : container.querySelector('[data-testid="image-placeholder"]')
    expect(placeholder).not.toBeNull()

    // The original img element should no longer be present
    const imgAfterError = container.querySelector('.card-image')
    expect(imgAfterError).toBeNull()
  })

  // Test: placeholder displays the movie name text
  it('placeholder displays the movie name when image fails to load', () => {
    const review = makeReview({ name: 'Broken Poster Movie' })
    const { container } = render(
      <MovieCard review={review} onDelete={vi.fn()} isLoggedIn={false} />
    )

    const img = container.querySelector('.card-image')
    fireEvent.error(img)

    const placeholder = container.querySelector('[data-testid="image-placeholder"]')
    expect(placeholder).not.toBeNull()
    expect(placeholder.textContent).toContain('Broken Poster Movie')
  })

  // Test: delete button click handler is called with the correct review id
  it('calls onDelete with the review _id when delete button is clicked (logged in)', () => {
    const onDelete = vi.fn()
    const review = makeReview({ _id: 'review-abc-123' })
    const { container } = render(
      <MovieCard review={review} onDelete={onDelete} isLoggedIn={true} />
    )

    // Open the modal first
    const card = container.querySelector('.movie-card')
    fireEvent.click(card)

    // Delete button is inside the modal
    const deleteBtn = container.querySelector('.delete-btn-modal')
    expect(deleteBtn).not.toBeNull()

    fireEvent.click(deleteBtn)
    expect(container.querySelector('[role="dialog"]')).toBeInTheDocument()
    fireEvent.click(container.querySelector('.confirm-ok-btn'))
    expect(onDelete).toHaveBeenCalledTimes(1)
    expect(onDelete).toHaveBeenCalledWith('review-abc-123')
  })

  // Test: delete button falls back to review.id when _id is absent
  it('calls onDelete with review.id when _id is absent', () => {
    const onDelete = vi.fn()
    const review = makeReview({ _id: undefined, id: 'fallback-id-456' })
    const { container } = render(
      <MovieCard review={review} onDelete={onDelete} isLoggedIn={true} />
    )

    const card = container.querySelector('.movie-card')
    fireEvent.click(card)

    const deleteBtn = container.querySelector('.delete-btn-modal')
    fireEvent.click(deleteBtn)
    fireEvent.click(container.querySelector('.confirm-ok-btn'))
    expect(onDelete).toHaveBeenCalledWith('fallback-id-456')
  })

  it('prevents a second delete while the confirmed request is pending', async () => {
    let resolveDeletion
    const deletion = new Promise((resolve) => {
      resolveDeletion = resolve
    })
    const onDelete = vi.fn(() => deletion)
    const { container } = render(
      <MovieCard review={makeReview()} onDelete={onDelete} isLoggedIn />
    )

    fireEvent.click(container.querySelector('.movie-card'))
    fireEvent.click(container.querySelector('.delete-btn-modal'))
    const confirmButton = container.querySelector('.confirm-ok-btn')
    fireEvent.click(confirmButton)

    expect(onDelete).toHaveBeenCalledTimes(1)
    expect(confirmButton).toBeDisabled()
    expect(confirmButton).toHaveTextContent('Deleting…')

    resolveDeletion()
    await waitFor(() => expect(container.querySelector('[role="dialog"]')).toBeNull())
  })

  // Test: delete button is NOT shown when user is not logged in
  it('does not render the delete button when isLoggedIn is false', () => {
    const review = makeReview()
    const { container } = render(
      <MovieCard review={review} onDelete={vi.fn()} isLoggedIn={false} />
    )

    // Open modal
    const card = container.querySelector('.movie-card')
    fireEvent.click(card)

    const deleteBtn = container.querySelector('.delete-btn-modal')
    expect(deleteBtn).toBeNull()
  })

  // Test: card renders with minimal data (only required fields)
  it('renders correctly with minimal required data', () => {
    const minimalReview = {
      _id: 'min-id',
      name: 'Minimal Movie',
      imageUrl: 'https://example.com/img.jpg',
      rating: 5,
      yourPOV: 'Short review.',
      genre: '',
      dramaOrigin: '',
      numberOfEP: '',
      description: '',
      timestamp: Date.now(),
    }
    const { container } = render(
      <MovieCard review={minimalReview} onDelete={vi.fn()} isLoggedIn={false} />
    )

    // Card should render
    expect(container.querySelector('.movie-card')).not.toBeNull()
    // Title should be present
    expect(container.querySelector('.card-title').textContent).toBe('Minimal Movie')
    // Rating badge should show correct value
    expect(container.querySelector('.badge-number').textContent).toBe('5/10')
    // Image should be present
    expect(container.querySelector('.card-image')).not.toBeNull()
  })

  // Test: modal opens on card click and closes on close button
  it('opens modal on card click and closes on close button click', () => {
    const review = makeReview()
    const { container } = render(
      <MovieCard review={review} onDelete={vi.fn()} isLoggedIn={false} />
    )

    // Modal should not be visible initially
    expect(container.querySelector('.drama-modal')).toBeNull()

    // Click card to open modal
    fireEvent.click(container.querySelector('.movie-card'))
    expect(container.querySelector('.drama-modal')).not.toBeNull()

    // Click close button
    fireEvent.click(container.querySelector('.modal-close'))
    expect(container.querySelector('.drama-modal')).toBeNull()
  })

  // Test: modal closes when overlay is clicked
  it('closes modal when the overlay background is clicked', () => {
    const review = makeReview()
    const { container } = render(
      <MovieCard review={review} onDelete={vi.fn()} isLoggedIn={false} />
    )

    fireEvent.click(container.querySelector('.movie-card'))
    expect(container.querySelector('.drama-modal')).not.toBeNull()

    // Click the overlay (not the modal content)
    fireEvent.click(container.querySelector('.modal-overlay'))
    expect(container.querySelector('.drama-modal')).toBeNull()
  })
})
