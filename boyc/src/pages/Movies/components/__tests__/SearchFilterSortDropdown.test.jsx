import { describe, expect, vi } from 'vitest'
import { render, screen, fireEvent } from '@testing-library/react'
import { fc, test as fcTest } from '@fast-check/vitest'
import SortDropdown from '../SortDropdown'
import SearchFilter from '../SearchFilter'

// Feature: movie-critic-diary, Property 15: Sort Selection Display
// For any sort option selection, the Sort_Dropdown should display the currently
// selected option as the visible value in the dropdown.

describe('SortDropdown - Property 15: Sort Selection Display', () => {
  fcTest.prop(
    [fc.constantFrom('newest', 'highest')],
    { numRuns: 100 }
  )('dropdown displays the currently selected sort option as its value', (sortOption) => {
    const onSortChange = vi.fn()
    const { container } = render(
      <SortDropdown sortOption={sortOption} onSortChange={onSortChange} />
    )

    const select = container.querySelector('select')
    expect(select).not.toBeNull()
    expect(select.value).toBe(sortOption)
  })
})

// Unit tests for SortDropdown
// Validates: Requirements 5.5

describe('SortDropdown - Unit Tests', () => {
  it('renders both sort options in the dropdown', () => {
    render(<SortDropdown sortOption="newest" onSortChange={vi.fn()} />)

    const select = screen.getByRole('combobox')
    const options = select.querySelectorAll('option')
    expect(options).toHaveLength(2)

    const values = Array.from(options).map((o) => o.value)
    expect(values).toContain('newest')
    expect(values).toContain('highest')
  })

  it('calls onSortChange with "highest" when that option is selected', () => {
    const onSortChange = vi.fn()
    render(<SortDropdown sortOption="newest" onSortChange={onSortChange} />)

    const select = screen.getByRole('combobox')
    fireEvent.change(select, { target: { value: 'highest' } })

    expect(onSortChange).toHaveBeenCalledWith('highest')
  })

  it('calls onSortChange with "newest" when that option is selected', () => {
    const onSortChange = vi.fn()
    render(<SortDropdown sortOption="highest" onSortChange={onSortChange} />)

    const select = screen.getByRole('combobox')
    fireEvent.change(select, { target: { value: 'newest' } })

    expect(onSortChange).toHaveBeenCalledWith('newest')
  })

  it('displays "newest" as selected when sortOption prop is "newest"', () => {
    render(<SortDropdown sortOption="newest" onSortChange={vi.fn()} />)
    expect(screen.getByRole('combobox').value).toBe('newest')
  })

  it('displays "highest" as selected when sortOption prop is "highest"', () => {
    render(<SortDropdown sortOption="highest" onSortChange={vi.fn()} />)
    expect(screen.getByRole('combobox').value).toBe('highest')
  })
})

// Unit tests for SearchFilter
// Validates: Requirements 4.1, 4.5

describe('SearchFilter - Unit Tests', () => {
  it('renders the search input field', () => {
    render(<SearchFilter searchTerm="" onSearchChange={vi.fn()} />)
    expect(screen.getByRole('textbox')).toBeInTheDocument()
  })

  it('displays the current searchTerm value in the input', () => {
    render(<SearchFilter searchTerm="Blade Runner" onSearchChange={vi.fn()} />)
    expect(screen.getByRole('textbox').value).toBe('Blade Runner')
  })

  it('calls onSearchChange with the new value when user types', () => {
    const onSearchChange = vi.fn()
    render(<SearchFilter searchTerm="" onSearchChange={onSearchChange} />)

    const input = screen.getByRole('textbox')
    fireEvent.change(input, { target: { value: 'Akira' } })

    expect(onSearchChange).toHaveBeenCalledWith('Akira')
  })

  it('calls onSearchChange with empty string when input is cleared', () => {
    const onSearchChange = vi.fn()
    render(<SearchFilter searchTerm="something" onSearchChange={onSearchChange} />)

    const input = screen.getByRole('textbox')
    fireEvent.change(input, { target: { value: '' } })

    expect(onSearchChange).toHaveBeenCalledWith('')
  })
})
