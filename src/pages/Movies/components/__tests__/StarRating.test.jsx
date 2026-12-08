import { describe, expect, vi } from 'vitest'
import { render, fireEvent } from '@testing-library/react'
import { fc, test as fcTest } from '@fast-check/vitest'
import StarRating from '../StarRating'

// Feature: movie-critic-diary, Property 8: Star Hover Highlighting
// For any star position (1-10) that receives a hover event, that star and all stars
// before it should be highlighted in yellow (#FFD700), while stars after it remain dimmed.

describe('StarRating - Property 8: Star Hover Highlighting', () => {
  fcTest.prop(
    [fc.integer({ min: 1, max: 10 })],
    { numRuns: 100 }
  )('hovering over star position highlights that star and all before it', (hoverPosition) => {
    const onRatingChange = vi.fn()
    const { container } = render(<StarRating rating={0} onRatingChange={onRatingChange} />)

    const stars = container.querySelectorAll('.star')
    expect(stars).toHaveLength(10)

    // Hover over the target star
    fireEvent.mouseEnter(stars[hoverPosition - 1])

    // Stars at positions 1..hoverPosition should be active (highlighted)
    for (let i = 0; i < hoverPosition; i++) {
      expect(stars[i]).toHaveClass('active')
    }

    // Stars after hoverPosition should NOT be active (dimmed)
    for (let i = hoverPosition; i < 10; i++) {
      expect(stars[i]).not.toHaveClass('active')
    }
  })

  fcTest.prop(
    [fc.integer({ min: 1, max: 10 })],
    { numRuns: 100 }
  )('after mouse leaves, hover highlighting is cleared', (hoverPosition) => {
    const onRatingChange = vi.fn()
    const { container } = render(<StarRating rating={0} onRatingChange={onRatingChange} />)

    const stars = container.querySelectorAll('.star')
    const starsContainer = container.querySelector('.stars')

    // Hover then leave
    fireEvent.mouseEnter(stars[hoverPosition - 1])
    fireEvent.mouseLeave(starsContainer)

    // With rating=0, no stars should be active after mouse leaves
    for (let i = 0; i < 10; i++) {
      expect(stars[i]).not.toHaveClass('active')
    }
  })
})

// Feature: movie-critic-diary, Property 9: Star Click Rating Selection
// For any star position (1-10) that is clicked, the rating should be set to that
// position's value, and the component should display that rating both visually and numerically.

describe('StarRating - Property 9: Star Click Rating Selection', () => {
  fcTest.prop(
    [fc.integer({ min: 1, max: 10 })],
    { numRuns: 100 }
  )('clicking a star calls onRatingChange with the correct value', (starPosition) => {
    const onRatingChange = vi.fn()
    const { container } = render(<StarRating rating={0} onRatingChange={onRatingChange} />)

    const stars = container.querySelectorAll('.star')
    fireEvent.click(stars[starPosition - 1])

    expect(onRatingChange).toHaveBeenCalledWith(starPosition)
  })

  fcTest.prop(
    [fc.integer({ min: 1, max: 10 })],
    { numRuns: 100 }
  )('numeric rating display shows the correct value after click', (starPosition) => {
    const onRatingChange = vi.fn()
    // Render with the rating already set to simulate post-click state
    const { container } = render(<StarRating rating={starPosition} onRatingChange={onRatingChange} />)

    const ratingValue = container.querySelector('.rating-value')
    expect(ratingValue).not.toBeNull()
    expect(ratingValue.textContent).toBe(`${starPosition}/10`)
  })

  fcTest.prop(
    [fc.integer({ min: 1, max: 10 })],
    { numRuns: 100 }
  )('clicked star and all stars before it have the active class', (starPosition) => {
    const onRatingChange = vi.fn()
    const { container } = render(<StarRating rating={starPosition} onRatingChange={onRatingChange} />)

    const stars = container.querySelectorAll('.star')
    expect(stars).toHaveLength(10)

    // Stars 1..starPosition should be active
    for (let i = 0; i < starPosition; i++) {
      expect(stars[i]).toHaveClass('active')
    }

    // Stars after starPosition should NOT be active
    for (let i = starPosition; i < 10; i++) {
      expect(stars[i]).not.toHaveClass('active')
    }
  })
})

// Feature: movie-critic-diary, Property 10: Rating Update Capability
// For any initial rating value and any different star position, clicking the new star
// position should update the rating to the new value, demonstrating that ratings can
// be changed after initial selection.

describe('StarRating - Property 10: Rating Update Capability', () => {
  fcTest.prop(
    [
      fc.integer({ min: 1, max: 10 }),
      fc.integer({ min: 1, max: 10 }),
    ],
    { numRuns: 100 }
  )('clicking a different star position calls onRatingChange with the new value', (initialRating, newRating) => {
    fc.pre(initialRating !== newRating)

    const onRatingChange = vi.fn()
    const { container } = render(<StarRating rating={initialRating} onRatingChange={onRatingChange} />)

    const stars = container.querySelectorAll('.star')
    expect(stars).toHaveLength(10)

    // Click the new star position
    fireEvent.click(stars[newRating - 1])

    // onRatingChange should be called with the new position value
    expect(onRatingChange).toHaveBeenCalledWith(newRating)
  })
})

// Unit tests for StarRating edge cases
// Validates: Requirements 3.1, 3.5

describe('StarRating - Unit Tests: Edge Cases', () => {
  it('initial state: rating=0 shows no active stars and displays "0/10"', () => {
    const onRatingChange = vi.fn()
    const { container } = render(<StarRating rating={0} onRatingChange={onRatingChange} />)

    const stars = container.querySelectorAll('.star')
    expect(stars).toHaveLength(10)

    stars.forEach((star) => {
      expect(star).not.toHaveClass('active')
    })

    const ratingValue = container.querySelector('.rating-value')
    expect(ratingValue).not.toBeNull()
    expect(ratingValue.textContent).toBe('0/10')
  })

  it('boundary value rating=1: only the first star has active class', () => {
    const onRatingChange = vi.fn()
    const { container } = render(<StarRating rating={1} onRatingChange={onRatingChange} />)

    const stars = container.querySelectorAll('.star')
    expect(stars[0]).toHaveClass('active')

    for (let i = 1; i < 10; i++) {
      expect(stars[i]).not.toHaveClass('active')
    }
  })

  it('boundary value rating=10: all 10 stars have active class', () => {
    const onRatingChange = vi.fn()
    const { container } = render(<StarRating rating={10} onRatingChange={onRatingChange} />)

    const stars = container.querySelectorAll('.star')
    stars.forEach((star) => {
      expect(star).toHaveClass('active')
    })
  })

  it('mouse leave clears hover state: after hovering and leaving, stars reflect original rating', () => {
    const onRatingChange = vi.fn()
    const { container } = render(<StarRating rating={3} onRatingChange={onRatingChange} />)

    const stars = container.querySelectorAll('.star')
    const starsContainer = container.querySelector('.stars')

    // Hover over star 7 — should show 7 active stars
    fireEvent.mouseEnter(stars[6])
    for (let i = 0; i < 7; i++) {
      expect(stars[i]).toHaveClass('active')
    }

    // Mouse leaves — should revert to rating=3
    fireEvent.mouseLeave(starsContainer)
    for (let i = 0; i < 3; i++) {
      expect(stars[i]).toHaveClass('active')
    }
    for (let i = 3; i < 10; i++) {
      expect(stars[i]).not.toHaveClass('active')
    }
  })
})
