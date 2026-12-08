import { fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { describe, expect, it, vi } from 'vitest';
import TopNav from '../TopNav';

vi.mock('../../context/AuthContext', () => ({
  useAuth: () => ({
    isLoggedIn: false,
    username: '',
    logout: vi.fn(),
  }),
}));

vi.mock('../../components/LoginModal', () => ({ default: () => null }));
vi.mock('../../components/SettingsModal', () => ({ default: () => null }));
vi.mock('../../components/SearchBar', () => ({ default: () => null }));

describe('TopNav mobile menu', () => {
  it('keeps menu links clickable before navigating and closing the menu', () => {
    const { container } = render(
      <MemoryRouter initialEntries={['/add-review']}>
        <TopNav />
        <Routes>
          <Route path="/library" element={<p>Library destination</p>} />
        </Routes>
      </MemoryRouter>
    );

    fireEvent.click(screen.getByRole('button', { name: 'Open menu' }));
    const libraryLink = container.querySelector('.mobile-nav-item[href="/library"]');

    fireEvent.mouseDown(libraryLink);
    expect(screen.getByRole('button', { name: 'Close menu' })).toBeInTheDocument();

    fireEvent.click(libraryLink);

    expect(screen.getByText('Library destination')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Close menu' })).not.toBeInTheDocument();
  });
});
