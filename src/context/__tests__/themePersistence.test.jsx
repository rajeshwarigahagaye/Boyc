import { act, fireEvent, render, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

const { loginMock } = vi.hoisted(() => ({ loginMock: vi.fn() }));

vi.mock('../../services/api', () => ({
  authAPI: {
    login: loginMock,
    register: vi.fn(),
  },
  getFriendlyApiError: (_error, fallback) => fallback,
  usersAPI: {
    updateTheme: vi.fn(),
  },
}));

import { AuthProvider, useAuth } from '../AuthContext';
import { ThemeProvider, useTheme } from '../ThemeContext';

const userTheme = {
  id: 'user-id',
  username: 'test-user',
  primaryColor: '#ff00ff',
  secondaryColor: '#123456',
};

const ThemeControls = () => {
  const { login, logout } = useAuth();
  const { primaryColor, secondaryColor } = useTheme();

  return (
    <>
      <button onClick={() => login({ identifier: 'test-user', password: 'password' })}>
        Sign in
      </button>
      <button onClick={logout}>Sign out</button>
      <p>Primary: {primaryColor}</p>
      <p>Secondary: {secondaryColor}</p>
    </>
  );
};

describe('theme persistence across logout and login', () => {
  beforeEach(() => {
    localStorage.clear();
    loginMock.mockReset().mockResolvedValue({
      data: { token: 'test-token', user: userTheme },
    });
  });

  it('keeps the user theme on logout and reapplies it after signing in again', async () => {
    render(
      <AuthProvider>
        <ThemeProvider>
          <ThemeControls />
        </ThemeProvider>
      </AuthProvider>
    );

    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: 'Sign in' }));
    });
    expect(await screen.findByText('Primary: #ff00ff')).toBeInTheDocument();
    expect(screen.getByText('Secondary: #123456')).toBeInTheDocument();

    const navigationTimer = vi.spyOn(globalThis, 'setTimeout').mockImplementation(() => 0);
    fireEvent.click(screen.getByRole('button', { name: 'Sign out' }));

    expect(localStorage.getItem('primaryColor')).toBe('#ff00ff');
    expect(localStorage.getItem('secondaryColor')).toBe('#123456');
    expect(screen.getByText('Primary: #FFD700')).toBeInTheDocument();
    expect(screen.getByText('Secondary: #080810')).toBeInTheDocument();
    expect(document.documentElement.style.getPropertyValue('--gold')).toBe('#FFD700');

    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: 'Sign in' }));
    });

    expect(screen.getByText('Primary: #ff00ff')).toBeInTheDocument();
    expect(screen.getByText('Secondary: #123456')).toBeInTheDocument();
    expect(loginMock).toHaveBeenCalledTimes(2);
    navigationTimer.mockRestore();
  });

  it('uses the default theme while signed out without discarding saved preferences', () => {
    localStorage.setItem('primaryColor', userTheme.primaryColor);
    localStorage.setItem('secondaryColor', userTheme.secondaryColor);

    render(
      <AuthProvider>
        <ThemeProvider>
          <ThemeControls />
        </ThemeProvider>
      </AuthProvider>
    );

    expect(screen.getByText('Primary: #FFD700')).toBeInTheDocument();
    expect(screen.getByText('Secondary: #080810')).toBeInTheDocument();
    expect(localStorage.getItem('primaryColor')).toBe(userTheme.primaryColor);
    expect(localStorage.getItem('secondaryColor')).toBe(userTheme.secondaryColor);
  });
});
