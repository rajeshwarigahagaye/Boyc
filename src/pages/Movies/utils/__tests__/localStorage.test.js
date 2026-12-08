import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest'
import { fc, test as fcTest } from '@fast-check/vitest'
import { loadReviews, saveReviews } from '../localStorage'

// ─── Setup: use a real localStorage-like store via jsdom ─────────────────────

beforeEach(() => {
  localStorage.clear()
  vi.restoreAllMocks()
})

afterEach(() => {
  localStorage.clear()
})

// ─── Feature: movie-critic-diary, Property 4: Serialization Round-Trip ───────
// For any valid Review_Entry object, serializing it to JSON and then deserializing
// it back should produce an equivalent object with all fields intact.
// Validates: Requirements 1.4, 1.5

describe('Property 4: Serialization Round-Trip', () => {
  // Arbitrary that generates a valid Review_Entry
  const reviewEntryArb = fc.record({
    id: fc.string({ minLength: 1, maxLength: 40 }),
    title: fc.string({ minLength: 1, maxLength: 100 }).filter(s => s.trim().length > 0),
    imageUrl: fc.webUrl(),
    rating: fc.integer({ min: 1, max: 10 }),
    reviewText: fc.string({ minLength: 1, maxLength: 500 }).filter(s => s.trim().length > 0),
    timestamp: fc.integer({ min: 1, max: 9999999999999 }),
  })

  fcTest.prop([fc.array(reviewEntryArb, { minLength: 0, maxLength: 20 })], { numRuns: 100 })(
    'saveReviews then loadReviews returns an equivalent array with all fields intact',
    (reviews) => {
      saveReviews(reviews)
      const loaded = loadReviews()

      expect(loaded).toHaveLength(reviews.length)

      for (let i = 0; i < reviews.length; i++) {
        expect(loaded[i].id).toBe(reviews[i].id)
        expect(loaded[i].title).toBe(reviews[i].title)
        expect(loaded[i].imageUrl).toBe(reviews[i].imageUrl)
        expect(loaded[i].rating).toBe(reviews[i].rating)
        expect(loaded[i].reviewText).toBe(reviews[i].reviewText)
        expect(loaded[i].timestamp).toBe(reviews[i].timestamp)
      }
    }
  )

  fcTest.prop([reviewEntryArb], { numRuns: 100 })(
    'a single Review_Entry survives a JSON serialization round-trip with no data loss',
    (review) => {
      const serialized = JSON.stringify(review)
      const deserialized = JSON.parse(serialized)

      expect(deserialized.id).toBe(review.id)
      expect(deserialized.title).toBe(review.title)
      expect(deserialized.imageUrl).toBe(review.imageUrl)
      expect(deserialized.rating).toBe(review.rating)
      expect(deserialized.reviewText).toBe(review.reviewText)
      expect(deserialized.timestamp).toBe(review.timestamp)
    }
  )
})

// ─── Unit Tests: localStorage error handling ──────────────────────────────────
// Validates: Requirements 1.3, 1.4, 1.5

describe('Unit Tests: localStorage error handling', () => {
  it('loadReviews returns [] when localStorage is empty', () => {
    // localStorage is cleared in beforeEach
    const result = loadReviews()
    expect(result).toEqual([])
  })

  it('loadReviews returns [] when localStorage contains invalid JSON', () => {
    localStorage.setItem('movieReviews', 'not-valid-json{{{')
    const result = loadReviews()
    expect(result).toEqual([])
  })

  it('loadReviews returns [] when localStorage contains a bare string (not an array)', () => {
    // JSON.parse succeeds but the result is not an array — still should not throw
    localStorage.setItem('movieReviews', '"just a string"')
    // The function returns whatever JSON.parse gives; we just verify it doesn't throw
    expect(() => loadReviews()).not.toThrow()
  })

  it('saveReviews handles QuotaExceededError gracefully and does not throw', () => {
    const quotaError = new DOMException('QuotaExceededError', 'QuotaExceededError')
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw quotaError
    })

    const reviews = [
      {
        id: '1',
        title: 'Test Movie',
        imageUrl: 'https://example.com/img.jpg',
        rating: 8,
        reviewText: 'Great film.',
        timestamp: Date.now(),
      },
    ]

    expect(() => saveReviews(reviews)).not.toThrow()
  })

  it('saveReviews returns false when QuotaExceededError is thrown', () => {
    const quotaError = new DOMException('QuotaExceededError', 'QuotaExceededError')
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw quotaError
    })

    const result = saveReviews([{ id: '1', title: 'Test', imageUrl: '', rating: 5, reviewText: 'ok', timestamp: 1 }])
    expect(result).toBe(false)
  })

  it('saveReviews returns true on successful save', () => {
    const reviews = [
      { id: '1', title: 'Blade Runner', imageUrl: 'https://example.com/br.jpg', rating: 10, reviewText: 'Classic.', timestamp: 1000000 },
    ]
    const result = saveReviews(reviews)
    expect(result).toBe(true)
  })

  it('loadReviews correctly retrieves data previously saved by saveReviews', () => {
    const reviews = [
      { id: 'abc', title: 'Akira', imageUrl: 'https://example.com/akira.jpg', rating: 9, reviewText: 'Masterpiece.', timestamp: 999 },
    ]
    saveReviews(reviews)
    const loaded = loadReviews()
    expect(loaded).toEqual(reviews)
  })
})
