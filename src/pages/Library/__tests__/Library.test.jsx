import { beforeEach, describe, expect, it, vi } from 'vitest'
import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import Library from '../Library'
import { SearchProvider } from '../../../context/SearchContext'

const { apiState, getAllMock, deleteMock } = vi.hoisted(() => ({
  apiState: { reviews: [] },
  getAllMock: vi.fn(),
  deleteMock: vi.fn(),
}))

vi.mock('../../../context/AuthContext', () => ({
  useAuth: () => ({ isLoggedIn: true }),
}))

vi.mock('../../../services/api', async (importOriginal) => {
  const actual = await importOriginal()
  return {
    ...actual,
    reviewsAPI: {
      ...actual.reviewsAPI,
      getAll: getAllMock,
      delete: deleteMock,
    },
  }
})

function makeReview() {
  return {
    _id: 'review-to-delete',
    name: 'Test Drama',
    imageUrl: 'https://example.com/poster.jpg',
    rating: 8,
    yourPOV: 'A great watch.',
    genre: 'Drama',
    dramaOrigin: 'Korean',
    numberOfEP: 12,
    description: 'A test drama.',
    timestamp: Date.now(),
  }
}

function renderLibrary() {
  return render(
    <SearchProvider>
      <Library />
    </SearchProvider>
  )
}

function confirmReviewDeletion(container) {
  fireEvent.click(container.querySelector('.movie-card'))
  fireEvent.click(container.querySelector('.delete-btn-modal'))
  expect(screen.getByRole('dialog')).toHaveTextContent('This cannot be undone.')
  fireEvent.click(screen.getByRole('button', { name: 'Delete' }))
}

describe('Library review deletion', () => {
  beforeEach(() => {
    apiState.reviews = [makeReview()]
    getAllMock.mockReset().mockImplementation(async () => ({ data: apiState.reviews }))
    deleteMock.mockReset().mockImplementation(async (reviewId) => {
      apiState.reviews = apiState.reviews.filter((review) => review._id !== reviewId)
      return { data: { message: 'Review deleted successfully' } }
    })
  })

  it('deletes through the reviews API, refreshes the library, and removes the card', async () => {
    const { container } = renderLibrary()
    await screen.findByText('Test Drama')

    confirmReviewDeletion(container)

    await waitFor(() => expect(container.querySelector('.movie-card')).toBeNull())
    expect(deleteMock).toHaveBeenCalledWith('review-to-delete')
    expect(getAllMock).toHaveBeenCalledTimes(3)
    expect(await screen.findByText('Review deleted successfully!')).toBeInTheDocument()
  })

  it('keeps the review visible and displays a friendly message when deletion fails', async () => {
    deleteMock.mockRejectedValueOnce({ request: {} })
    const { container } = renderLibrary()
    await screen.findByText('Test Drama')

    confirmReviewDeletion(container)

    expect(await screen.findByText(/Unable to reach the BOYC backend/)).toBeInTheDocument()
    expect(container.querySelector('.movie-card')).not.toBeNull()
    expect(getAllMock).toHaveBeenCalledTimes(2)
  })

  it('shows a retry action instead of an empty-library message when loading fails', async () => {
    let shouldFail = true
    getAllMock.mockImplementation(async () => {
      if (shouldFail) throw { request: {} }
      return { data: [makeReview()] }
    })
    renderLibrary()

    expect(await screen.findByRole('alert')).toHaveTextContent('Unable to reach the BOYC backend')
    expect(screen.queryByText('Your library is empty')).not.toBeInTheDocument()

    shouldFail = false
    fireEvent.click(screen.getByRole('button', { name: 'Try Again' }))

    expect(await screen.findByText('Test Drama')).toBeInTheDocument()
    expect(screen.queryByRole('alert')).not.toBeInTheDocument()
  })

  it('prevents another delete request while the first request is pending', async () => {
    let resolveDeletion
    deleteMock.mockImplementationOnce(() => new Promise((resolve) => {
      resolveDeletion = resolve
    }))
    const { container } = renderLibrary()
    await screen.findByText('Test Drama')

    fireEvent.click(container.querySelector('.movie-card'))
    fireEvent.click(container.querySelector('.delete-btn-modal'))
    const confirmButton = screen.getByRole('button', { name: 'Delete' })
    fireEvent.click(confirmButton)
    expect(confirmButton).toBeDisabled()
    fireEvent.click(confirmButton)

    expect(deleteMock).toHaveBeenCalledTimes(1)
    apiState.reviews = []
    resolveDeletion({ data: { message: 'Review deleted successfully' } })
    await waitFor(() => expect(container.querySelector('.movie-card')).toBeNull())
  })
})
