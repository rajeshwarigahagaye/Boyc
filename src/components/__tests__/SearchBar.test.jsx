import { fireEvent, render } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import SearchBar from '../SearchBar';

const { setSearchTerm, clearSearch } = vi.hoisted(() => ({
  setSearchTerm: vi.fn(),
  clearSearch: vi.fn(),
}));

vi.mock('../../context/SearchContext', () => ({
  useSearch: () => ({
    searchTerm: '',
    setSearchTerm,
    clearSearch,
  }),
}));

describe('SearchBar', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('searches by text without showing a separate genre filter control', () => {
    const { container } = render(<SearchBar />);
    const input = container.querySelector('.search-input');

    fireEvent.change(input, { target: { value: 'Mystery' } });

    expect(setSearchTerm).toHaveBeenCalledWith('Mystery');
    expect(container.querySelector('.filter-btn')).toBeNull();
    expect(container.querySelector('.genre-dropdown')).toBeNull();
  });
});
