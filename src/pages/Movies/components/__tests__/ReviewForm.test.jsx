import { describe, expect, vi, it } from 'vitest'
import { render, fireEvent } from '@testing-library/react'
import { fc, test as fcTest } from '@fast-check/vitest'
import ReviewForm from '../ReviewForm'

// Feature: movie-critic-diary, Property 5: Form Validation State
// The submit button is enabled when at least one review field has a value.
// Validates: Requirements 2.5

/**
 * Helper: fill a form field by its label id
 */
function fillField(container, id, value) {
  const fieldIds = {
    name: 'rf-name',
    imageUrl: 'rf-imageUrl',
    genre: 'rf-genre',
    dramaOrigin: 'rf-dramaOrigin',
    numberOfEP: 'rf-numberOfEP',
    description: 'rf-description',
    yourPOV: 'rf-yourPOV',
  }
  const el = container.querySelector(`#${fieldIds[id] || id}`)
  if (!el) return
  fireEvent.change(el, { target: { value } })
}

/**
 * Helper: click a star by 1-based position to set the rating
 */
function clickStar(container, position) {
  const stars = container.querySelectorAll('.star')
  if (stars.length >= position) {
    fireEvent.click(stars[position - 1])
  }
}

/**
 * Helper: get the submit button
 */
function getSubmitButton(container) {
  return container.querySelector('button[type="submit"]')
}

describe('ReviewForm - Property 5: Form Validation State', () => {
  // Arbitraries for non-empty and possibly-empty strings
  const nonEmptyString = fc.string({ minLength: 1, maxLength: 50 }).filter(s => s.trim().length > 0)
  const maybeEmptyString = fc.oneof(fc.constant(''), nonEmptyString)
  const validRating = fc.integer({ min: 1, max: 10 })

  // Property: when ALL required fields are filled and rating > 0, submit is ENABLED
  fcTest.prop(
    [
      nonEmptyString, // name
      nonEmptyString.map(value => `https://example.com/${encodeURIComponent(value)}`), // imageUrl
      nonEmptyString, // genre
      nonEmptyString, // dramaOrigin
      fc.integer({ min: 1, max: 100 }).map(String), // numberOfEP (non-empty numeric string)
      nonEmptyString, // description
      nonEmptyString, // yourPOV
      validRating,    // rating > 0
    ],
    { numRuns: 100 }
  )(
    'submit button is ENABLED when all required fields are filled and rating > 0',
    (name, imageUrl, genre, dramaOrigin, numberOfEP, description, yourPOV, rating) => {
      const onSubmit = vi.fn()
      const { container } = render(<ReviewForm onSubmit={onSubmit} />)

      fillField(container, 'name', name)
      fillField(container, 'imageUrl', imageUrl)
      fillField(container, 'genre', genre)
      fillField(container, 'dramaOrigin', dramaOrigin)
      fillField(container, 'numberOfEP', numberOfEP)
      fillField(container, 'description', description)
      fillField(container, 'yourPOV', yourPOV)
      clickStar(container, rating)

      const btn = getSubmitButton(container)
      expect(btn).not.toBeNull()
      expect(btn.disabled).toBe(false)
    }
  )

  // Property: other populated fields are enough even when no rating is selected.
  fcTest.prop(
    [
      nonEmptyString,
      nonEmptyString,
      nonEmptyString,
      nonEmptyString,
      fc.integer({ min: 1, max: 100 }).map(String),
      nonEmptyString,
      nonEmptyString,
    ],
    { numRuns: 100 }
  )(
    'submit button is ENABLED when other fields are filled and rating is 0',
    (name, imageUrl, genre, dramaOrigin, numberOfEP, description, yourPOV) => {
      const onSubmit = vi.fn()
      const { container } = render(<ReviewForm onSubmit={onSubmit} />)

      fillField(container, 'name', name)
      fillField(container, 'imageUrl', imageUrl)
      fillField(container, 'genre', genre)
      fillField(container, 'dramaOrigin', dramaOrigin)
      fillField(container, 'numberOfEP', numberOfEP)
      fillField(container, 'description', description)
      fillField(container, 'yourPOV', yourPOV)
      // rating stays at 0 (initial state)

      const btn = getSubmitButton(container)
      expect(btn).not.toBeNull()
      expect(btn.disabled).toBe(false)
    }
  )

  // Property: other populated fields are enough when the name is empty.
  fcTest.prop(
    [
      maybeEmptyString, // name — may be empty
      nonEmptyString,
      nonEmptyString,
      nonEmptyString,
      fc.integer({ min: 1, max: 100 }).map(String),
      nonEmptyString,
      nonEmptyString,
      validRating,
    ],
    { numRuns: 100 }
  )(
    'submit button is ENABLED when name is empty but other fields are filled',
    (name, imageUrl, genre, dramaOrigin, numberOfEP, description, yourPOV, rating) => {
      // Only run when name is effectively empty after trim
      fc.pre(name.trim().length === 0)

      const onSubmit = vi.fn()
      const { container } = render(<ReviewForm onSubmit={onSubmit} />)

      fillField(container, 'name', name)
      fillField(container, 'imageUrl', imageUrl)
      fillField(container, 'genre', genre)
      fillField(container, 'dramaOrigin', dramaOrigin)
      fillField(container, 'numberOfEP', numberOfEP)
      fillField(container, 'description', description)
      fillField(container, 'yourPOV', yourPOV)
      clickStar(container, rating)

      const btn = getSubmitButton(container)
      expect(btn).not.toBeNull()
      expect(btn.disabled).toBe(false)
    }
  )

  fcTest.prop(
    [
      nonEmptyString,
      maybeEmptyString, // imageUrl — may be empty
      nonEmptyString,
      nonEmptyString,
      fc.integer({ min: 1, max: 100 }).map(String),
      nonEmptyString,
      nonEmptyString,
      validRating,
    ],
    { numRuns: 100 }
  )(
    'submit button is ENABLED when imageUrl is empty but other fields are filled',
    (name, imageUrl, genre, dramaOrigin, numberOfEP, description, yourPOV, rating) => {
      fc.pre(imageUrl.trim().length === 0)

      const onSubmit = vi.fn()
      const { container } = render(<ReviewForm onSubmit={onSubmit} />)

      fillField(container, 'name', name)
      fillField(container, 'imageUrl', imageUrl)
      fillField(container, 'genre', genre)
      fillField(container, 'dramaOrigin', dramaOrigin)
      fillField(container, 'numberOfEP', numberOfEP)
      fillField(container, 'description', description)
      fillField(container, 'yourPOV', yourPOV)
      clickStar(container, rating)

      const btn = getSubmitButton(container)
      expect(btn).not.toBeNull()
      expect(btn.disabled).toBe(false)
    }
  )

  fcTest.prop(
    [
      nonEmptyString,
      nonEmptyString,
      nonEmptyString,
      nonEmptyString,
      fc.integer({ min: 1, max: 100 }).map(String),
      nonEmptyString,
      maybeEmptyString, // yourPOV — may be empty
      validRating,
    ],
    { numRuns: 100 }
  )(
    'submit button is ENABLED when review text is empty but other fields are filled',
    (name, imageUrl, genre, dramaOrigin, numberOfEP, description, yourPOV, rating) => {
      fc.pre(yourPOV.trim().length === 0)

      const onSubmit = vi.fn()
      const { container } = render(<ReviewForm onSubmit={onSubmit} />)

      fillField(container, 'name', name)
      fillField(container, 'imageUrl', imageUrl)
      fillField(container, 'genre', genre)
      fillField(container, 'dramaOrigin', dramaOrigin)
      fillField(container, 'numberOfEP', numberOfEP)
      fillField(container, 'description', description)
      fillField(container, 'yourPOV', yourPOV)
      clickStar(container, rating)

      const btn = getSubmitButton(container)
      expect(btn).not.toBeNull()
      expect(btn.disabled).toBe(false)
    }
  )

  // Unit test: initial state — submit button is disabled
  it('submit button is disabled in the initial empty form state', () => {
    const { container } = render(<ReviewForm onSubmit={vi.fn()} />)
    const btn = getSubmitButton(container)
    expect(btn).not.toBeNull()
    expect(btn.disabled).toBe(true)
  })
})

// Feature: movie-critic-diary, Property 6: Review Creation with Timestamp
// For any valid form submission, a new Review_Entry should be created with all provided
// fields plus a timestamp, and the timestamp should be a valid Unix timestamp representing
// the creation time.
// Validates: Requirements 2.6

describe('ReviewForm - Property 6: Review Creation with Timestamp', () => {
  const nonEmptyString = fc.string({ minLength: 1, maxLength: 50 }).filter(s => s.trim().length > 0)
  const validRating = fc.integer({ min: 1, max: 10 })

  fcTest.prop(
    [
      nonEmptyString, // name
      nonEmptyString.map(value => `https://example.com/${encodeURIComponent(value)}`), // imageUrl
      nonEmptyString, // genre
      nonEmptyString, // dramaOrigin
      fc.integer({ min: 1, max: 100 }).map(String), // numberOfEP
      nonEmptyString, // description
      nonEmptyString, // yourPOV
      validRating,    // rating
    ],
    { numRuns: 100 }
  )(
    'onSubmit is called with all provided fields and a valid Unix timestamp close to Date.now()',
    (name, imageUrl, genre, dramaOrigin, numberOfEP, description, yourPOV, rating) => {
      const onSubmit = vi.fn()
      const { container } = render(<ReviewForm onSubmit={onSubmit} />)

      const before = Date.now()

      fillField(container, 'name', name)
      fillField(container, 'imageUrl', imageUrl)
      fillField(container, 'genre', genre)
      fillField(container, 'dramaOrigin', dramaOrigin)
      fillField(container, 'numberOfEP', numberOfEP)
      fillField(container, 'description', description)
      fillField(container, 'yourPOV', yourPOV)
      clickStar(container, rating)

      const submitBtn = getSubmitButton(container)
      fireEvent.click(submitBtn)

      const after = Date.now()

      // onSubmit must have been called exactly once
      expect(onSubmit).toHaveBeenCalledTimes(1)

      const reviewData = onSubmit.mock.calls[0][0]

      // All provided fields must be present
      expect(reviewData.name).toBe(name.trim())
      expect(reviewData.imageUrl).toBe(imageUrl.trim())
      expect(reviewData.genre).toBe(genre.trim())
      expect(reviewData.dramaOrigin).toBe(dramaOrigin.trim())
      expect(reviewData.numberOfEP).toBe(parseInt(numberOfEP))
      expect(reviewData.description).toBe(description.trim())
      expect(reviewData.yourPOV).toBe(yourPOV.trim())
      expect(reviewData.rating).toBe(rating)

      // Timestamp must be a valid positive integer (Unix ms timestamp)
      expect(typeof reviewData.timestamp).toBe('number')
      expect(Number.isInteger(reviewData.timestamp)).toBe(true)
      expect(reviewData.timestamp).toBeGreaterThan(0)

      // Timestamp must be within 5 seconds of the submission time
      expect(reviewData.timestamp).toBeGreaterThanOrEqual(before)
      expect(reviewData.timestamp).toBeLessThanOrEqual(after + 5000)
    }
  )
})

// Feature: movie-critic-diary, Property 7: Form Reset After Submission
// For any successful review submission, all form input fields (name, imageUrl, genre,
// dramaOrigin, numberOfEP, description, yourPOV, rating) should be cleared and reset
// to their initial empty/zero states.
// Validates: Requirements 2.7

describe('ReviewForm - Property 7: Form Reset After Submission', () => {
  const nonEmptyString = fc.string({ minLength: 1, maxLength: 50 }).filter(s => s.trim().length > 0)
  const validRating = fc.integer({ min: 1, max: 10 })

  fcTest.prop(
    [
      nonEmptyString, // name
      nonEmptyString.map(value => `https://example.com/${encodeURIComponent(value)}`), // imageUrl
      nonEmptyString, // genre
      nonEmptyString, // dramaOrigin
      fc.integer({ min: 1, max: 100 }).map(String), // numberOfEP
      nonEmptyString, // description
      nonEmptyString, // yourPOV
      validRating,    // rating
    ],
    { numRuns: 100 }
  )(
    'all form fields are cleared/reset to empty/zero after a successful submission',
    (name, imageUrl, genre, dramaOrigin, numberOfEP, description, yourPOV, rating) => {
      const onSubmit = vi.fn()
      const { container } = render(<ReviewForm onSubmit={onSubmit} />)

      // Fill all fields
      fillField(container, 'name', name)
      fillField(container, 'imageUrl', imageUrl)
      fillField(container, 'genre', genre)
      fillField(container, 'dramaOrigin', dramaOrigin)
      fillField(container, 'numberOfEP', numberOfEP)
      fillField(container, 'description', description)
      fillField(container, 'yourPOV', yourPOV)
      clickStar(container, rating)

      // Submit the form
      const submitBtn = getSubmitButton(container)
      fireEvent.click(submitBtn)

      // onSubmit must have been called (confirming successful submission)
      expect(onSubmit).toHaveBeenCalledTimes(1)

      // All text/textarea fields should be reset to empty string
      expect(container.querySelector('#rf-name').value).toBe('')
      expect(container.querySelector('#rf-imageUrl').value).toBe('')
      expect(container.querySelector('#rf-genre').value).toBe('')
      expect(container.querySelector('#rf-dramaOrigin').value).toBe('')
      expect(container.querySelector('#rf-numberOfEP').value).toBe('')
      expect(container.querySelector('#rf-description').value).toBe('')
      expect(container.querySelector('#rf-yourPOV').value).toBe('')

      // Rating stars should be reset: no star should have the 'active' class
      const stars = container.querySelectorAll('.star')
      const activeStars = Array.from(stars).filter(s => s.classList.contains('active'))
      expect(activeStars.length).toBe(0)
    }
  )
})

// Feature: movie-critic-diary, Unit Tests: UI Structure
// Tests that all required input fields render, submit button disabled state,
// and form submission flow.
// Validates: Requirements 2.1, 2.2, 2.3, 2.4

describe('ReviewForm - Unit Tests: UI Structure', () => {
  it.each([
    ['name', 'Only this title'],
    ['genre', 'Only this genre'],
    ['description', 'Only this description'],
    ['yourPOV', 'Only this review'],
  ])('allows submission when only %s is provided', (field, value) => {
    const onSubmit = vi.fn()
    const { container } = render(<ReviewForm onSubmit={onSubmit} />)

    fillField(container, field, value)

    const button = getSubmitButton(container)
    expect(button.disabled).toBe(false)
    fireEvent.click(button)
    expect(onSubmit).toHaveBeenCalledTimes(1)
    expect(onSubmit.mock.calls[0][0][field]).toBe(value)
  })

  it('renders all required input fields (name, imageUrl, reviewText/yourPOV, and StarRating)', () => {
    const { container } = render(<ReviewForm onSubmit={vi.fn()} />)

    expect(container.querySelector('#rf-name')).not.toBeNull()
    expect(container.querySelector('#rf-imageUrl')).not.toBeNull()
    expect(container.querySelector('#rf-yourPOV')).not.toBeNull()
    // StarRating renders stars with class 'star'
    const stars = container.querySelectorAll('.star')
    expect(stars.length).toBeGreaterThan(0)
  })

  it('submit button is disabled when form is empty (initial state)', () => {
    const { container } = render(<ReviewForm onSubmit={vi.fn()} />)
    const btn = getSubmitButton(container)
    expect(btn).not.toBeNull()
    expect(btn.disabled).toBe(true)
  })

  it('submit button becomes enabled when all required fields are filled', () => {
    const { container } = render(<ReviewForm onSubmit={vi.fn()} />)

    fillField(container, 'name', 'My Drama')
    fillField(container, 'imageUrl', 'https://example.com/poster.jpg')
    fillField(container, 'genre', 'Romance')
    fillField(container, 'dramaOrigin', 'Korean')
    fillField(container, 'numberOfEP', '16')
    fillField(container, 'description', 'A great drama about love.')
    fillField(container, 'yourPOV', 'I loved every episode!')
    clickStar(container, 8)

    const btn = getSubmitButton(container)
    expect(btn.disabled).toBe(false)
  })

  it('calls onSubmit with correct data when form is submitted with all fields filled', () => {
    const onSubmit = vi.fn()
    const { container } = render(<ReviewForm onSubmit={onSubmit} />)

    fillField(container, 'name', 'Crash Landing on You')
    fillField(container, 'imageUrl', 'https://example.com/cloy.jpg')
    fillField(container, 'genre', 'Romance')
    fillField(container, 'dramaOrigin', 'Korean')
    fillField(container, 'numberOfEP', '16')
    fillField(container, 'description', 'A North Korean soldier falls for a South Korean heiress.')
    fillField(container, 'yourPOV', 'Absolutely stunning drama!')
    clickStar(container, 9)

    const btn = getSubmitButton(container)
    fireEvent.click(btn)

    expect(onSubmit).toHaveBeenCalledTimes(1)
    const submitted = onSubmit.mock.calls[0][0]
    expect(submitted.name).toBe('Crash Landing on You')
    expect(submitted.imageUrl).toBe('https://example.com/cloy.jpg')
    expect(submitted.genre).toBe('Romance')
    expect(submitted.dramaOrigin).toBe('Korean')
    expect(submitted.numberOfEP).toBe(16)
    expect(submitted.description).toBe('A North Korean soldier falls for a South Korean heiress.')
    expect(submitted.yourPOV).toBe('Absolutely stunning drama!')
    expect(submitted.rating).toBe(9)
    expect(typeof submitted.timestamp).toBe('number')
  })
})
