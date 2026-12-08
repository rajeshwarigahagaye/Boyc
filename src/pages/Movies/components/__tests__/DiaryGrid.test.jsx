import { describe, expect, vi, it } from 'vitest'
import { render, fireEvent } from '@testing-library/react'
import { fc, test as fcTest } from '@fast-check/vitest'
import DiaryGrid from '../DiaryGrid'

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

/** Arbitrary for a non-empty array of reviews (1–10 items). */
const reviewsArrayArbitrary = fc.array(reviewArbitrary, { minLength: 1, maxLength: 10 })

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

// ===========================================================================
// Task 7.2 — Property 18: Grid Spacing Consistency
// Feature: movie-critic-diary, Property 18: Grid Spacing Consistency
// For any viewport size, the DiaryGrid should maintain consistent spacing
// (24px gap) between MovieCard components.
// Validates: Requirements 7.5
// ===========================================================================

describe('DiaryGrid - Property 18: Grid Spacing Consistency', () => {
  // Property: the grid container always carries the CSS class that applies
  // the 24px (1.5rem) gap between MovieCard components, regardless of the
  // number or content of the reviews passed in.
  fcTest.prop([reviewsArrayArbitrary], { numRuns: 100 })(
    'grid container carries the diary-grid CSS class that applies 24px gap spacing for any set of reviews',
    (reviews) => {
      const { container } = render(
        <DiaryGrid reviews={reviews} onDelete={vi.fn()} isLoggedIn={false} />
      )
      // The .diary-grid class is defined in DiaryGrid.css with gap: 1.5rem (24px)
      const grid = container.querySelector('[data-testid="diary-grid"]')
      expect(grid).not.toBeNull()
      expect(grid.classList.contains('diary-grid')).toBe(true)
    }
  )
})

// ===========================================================================
// Task 7.3 — Unit Tests for DiaryGrid Responsive Behavior
// Validates: Requirements 7.2, 7.3, 7.4
// ===========================================================================

describe('DiaryGrid - Unit Tests: Responsive Behavior', () => {
  // Test: empty state message is shown when reviews array is empty
  it('displays empty state message when no reviews are provided', () => {
    const { container } = render(
      <DiaryGrid reviews={[]} onDelete={vi.fn()} isLoggedIn={false} />
    )
    const emptyState = container.querySelector('.empty-state')
    expect(emptyState).not.toBeNull()

    const message = container.querySelector('.empty-message')
    expect(message).not.toBeNull()
    expect(container.querySelector('.empty-heading')).toHaveTextContent('Your library is empty')
    expect(message).toHaveTextContent('Add your first drama review to get started!')
  })

  it('shows a search-specific empty state when active filters return no reviews', () => {
    const { container } = render(
      <DiaryGrid reviews={[]} onDelete={vi.fn()} isLoggedIn={false} searchActive />
    )

    expect(container.querySelector('.empty-heading')).toHaveTextContent('No matching dramas found')
    expect(container.querySelector('.empty-message')).toHaveTextContent(
      'Try a different search term or clear the filter.'
    )
  })

  // Test: grid container is NOT rendered when reviews array is empty
  it('does not render the diary-grid container when reviews array is empty', () => {
    const { container } = render(
      <DiaryGrid reviews={[]} onDelete={vi.fn()} isLoggedIn={false} />
    )
    const grid = container.querySelector('[data-testid="diary-grid"]')
    expect(grid).toBeNull()
  })

  // Test: renders a MovieCard for each review in the array
  it('renders one MovieCard per review in the reviews array', () => {
    const reviews = [
      makeReview({ _id: 'id-1', name: 'Movie One' }),
      makeReview({ _id: 'id-2', name: 'Movie Two' }),
      makeReview({ _id: 'id-3', name: 'Movie Three' }),
    ]
    const { container } = render(
      <DiaryGrid reviews={reviews} onDelete={vi.fn()} isLoggedIn={false} />
    )
    const cards = container.querySelectorAll('.movie-card')
    expect(cards.length).toBe(3)
  })

  // Test: grid container has the diary-grid CSS class for responsive layout
  it('grid container has the diary-grid CSS class for responsive layout', () => {
    const reviews = [makeReview()]
    const { container } = render(
      <DiaryGrid reviews={reviews} onDelete={vi.fn()} isLoggedIn={false} />
    )
    const grid = container.querySelector('[data-testid="diary-grid"]')
    expect(grid).not.toBeNull()
    expect(grid.classList.contains('diary-grid')).toBe(true)
  })

  // Test: single review renders correctly (boundary case)
  it('renders correctly with a single review', () => {
    const reviews = [makeReview({ _id: 'single-id', name: 'Solo Movie' })]
    const { container } = render(
      <DiaryGrid reviews={reviews} onDelete={vi.fn()} isLoggedIn={false} />
    )
    const cards = container.querySelectorAll('.movie-card')
    expect(cards.length).toBe(1)

    const grid = container.querySelector('[data-testid="diary-grid"]')
    expect(grid).not.toBeNull()
  })

  // Test: onDelete prop is passed down to MovieCard components
  it('passes onDelete handler to each MovieCard', () => {
    const onDelete = vi.fn()
    const reviews = [
      makeReview({ _id: 'del-id-1', name: 'Delete Me' }),
    ]
    const { container } = render(
      <DiaryGrid reviews={reviews} onDelete={onDelete} isLoggedIn={true} />
    )

    // Open the modal to access the delete button
    const card = container.querySelector('.movie-card')
    fireEvent.click(card)

    const deleteBtn = container.querySelector('.delete-btn-modal')
    expect(deleteBtn).not.toBeNull()
    fireEvent.click(deleteBtn)
    expect(container.querySelector('[role="dialog"]')).toBeInTheDocument()
    fireEvent.click(container.querySelector('.confirm-ok-btn'))

    expect(onDelete).toHaveBeenCalledTimes(1)
    expect(onDelete).toHaveBeenCalledWith('del-id-1')
  })
})
