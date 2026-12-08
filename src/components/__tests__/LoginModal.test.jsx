import { beforeEach, describe, expect, it, vi } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import LoginModal from '../LoginModal';

const { loginMock, registerMock } = vi.hoisted(() => ({
  loginMock: vi.fn(),
  registerMock: vi.fn()
}));

vi.mock('../../context/AuthContext', () => ({
  useAuth: () => ({ login: loginMock, register: registerMock })
}));

const renderLogin = () => render(
  <MemoryRouter>
    <LoginModal isOpen onClose={vi.fn()} />
  </MemoryRouter>
);

describe('LoginModal authentication validation', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    sessionStorage.clear();
    window.history.replaceState({}, '', '/');
  });

  it('rejects an invalid registration email before calling the API', async () => {
    const user = userEvent.setup();
    renderLogin();
    await user.click(screen.getByRole('button', { name: /register/i }));
    await user.type(screen.getByLabelText('Username'), 'critic');
    await user.type(screen.getByLabelText('Email'), 'not-an-email');
    await user.type(screen.getByLabelText('Password'), 'StrongPass1');
    await user.type(screen.getByLabelText('Confirm Password'), 'StrongPass1');
    await user.click(screen.getByRole('button', { name: 'Register', exact: true }));

    expect(screen.getByRole('alert')).toHaveTextContent('valid email address');
    expect(registerMock).not.toHaveBeenCalled();
  });

  it('rejects a password mismatch before calling the API', async () => {
    const user = userEvent.setup();
    renderLogin();
    await user.click(screen.getByRole('button', { name: /register/i }));
    await user.type(screen.getByLabelText('Username'), 'critic');
    await user.type(screen.getByLabelText('Email'), 'critic@example.com');
    await user.type(screen.getByLabelText('Password'), 'StrongPass1');
    await user.type(screen.getByLabelText('Confirm Password'), 'DifferentPass1');
    await user.click(screen.getByRole('button', { name: 'Register', exact: true }));

    expect(screen.getByRole('alert')).toHaveTextContent('Passwords do not match');
    expect(registerMock).not.toHaveBeenCalled();
  });

  it('passes registration confirmation and allows login by email', async () => {
    const user = userEvent.setup();
    registerMock.mockResolvedValueOnce({ success: true });
    const { rerender } = renderLogin();
    await user.click(screen.getByRole('button', { name: /register/i }));
    await user.type(screen.getByLabelText('Username'), 'critic');
    await user.type(screen.getByLabelText('Email'), 'critic@example.com');
    await user.type(screen.getByLabelText('Password'), 'StrongPass1');
    await user.type(screen.getByLabelText('Confirm Password'), 'StrongPass1');
    await user.click(screen.getByRole('button', { name: 'Register', exact: true }));

    await waitFor(() => expect(registerMock).toHaveBeenCalledWith({
      username: 'critic',
      email: 'critic@example.com',
      password: 'StrongPass1',
      confirmPassword: 'StrongPass1'
    }));

    rerender(
      <MemoryRouter>
        <LoginModal isOpen onClose={vi.fn()} />
      </MemoryRouter>
    );
    loginMock.mockResolvedValueOnce({ success: true });
    await user.type(screen.getByLabelText('Username or email'), 'critic@example.com');
    await user.type(screen.getByLabelText('Password'), 'StrongPass1');
    await user.click(screen.getByRole('button', { name: 'Login', exact: true }));

    await waitFor(() => expect(loginMock).toHaveBeenCalledWith({
      identifier: 'critic@example.com',
      password: 'StrongPass1'
    }));
  });

  it('shows a friendly credential error returned by the authentication service', async () => {
    const user = userEvent.setup();
    loginMock.mockResolvedValueOnce({ success: false, error: 'Invalid username/email or password' });
    renderLogin();
    await user.type(screen.getByLabelText('Username or email'), 'critic@example.com');
    await user.type(screen.getByLabelText('Password'), 'wrong-password');
    await user.click(screen.getByRole('button', { name: 'Login', exact: true }));

    expect(await screen.findByRole('alert')).toHaveTextContent('Invalid username/email or password');
  });

  it('displays the session-expiry notice after a protected API request is rejected', () => {
    window.history.replaceState({}, '', '/Boyc/?session=expired');
    renderLogin();

    expect(screen.getByRole('alert')).toHaveTextContent('session has expired');
  });
});
