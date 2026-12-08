import { beforeEach, describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';

vi.mock('../../../services/api', () => ({
  authAPI: {
    forgotPassword: vi.fn(),
    validateResetToken: vi.fn(),
    resetPassword: vi.fn()
  },
  getFriendlyApiError: (error, fallback) => error?.response?.data?.error || fallback
}));

import { authAPI } from '../../../services/api';
import ForgotPassword from '../ForgotPassword';
import ResetPassword from '../ResetPassword';
import PasswordResetSuccess from '../PasswordResetSuccess';

describe('Password reset pages', () => {
  const validToken = 'a'.repeat(64);

  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('validates email and shows the generic request confirmation', async () => {
    authAPI.forgotPassword.mockResolvedValue({
      data: { message: 'If an account exists for that email, a password reset link will be sent.' }
    });
    render(
      <MemoryRouter>
        <ForgotPassword />
      </MemoryRouter>
    );

    fireEvent.change(screen.getByLabelText('Email address'), { target: { value: 'bad-email' } });
    fireEvent.click(screen.getByRole('button', { name: 'Send Reset Link' }));
    expect(await screen.findByRole('alert')).toHaveTextContent('valid email address');
    expect(authAPI.forgotPassword).not.toHaveBeenCalled();

    fireEvent.change(screen.getByLabelText('Email address'), { target: { value: 'person@example.com' } });
    fireEvent.click(screen.getByRole('button', { name: 'Send Reset Link' }));
    expect(await screen.findByRole('status')).toHaveTextContent('If an account exists');
    expect(authAPI.forgotPassword).toHaveBeenCalledWith('person@example.com');
  });

  it('rejects an expired reset link without showing the password form', async () => {
    authAPI.validateResetToken.mockRejectedValue({
      response: { data: { error: 'This password reset link is invalid or has expired.' } }
    });
    render(
      <MemoryRouter initialEntries={[`/reset-password?token=${'b'.repeat(64)}`]}>
        <ResetPassword />
      </MemoryRouter>
    );

    expect(await screen.findByRole('alert')).toHaveTextContent('invalid or has expired');
    expect(screen.queryByLabelText('New password')).not.toBeInTheDocument();
  });

  it('confirms password match and completes a valid password reset', async () => {
    authAPI.validateResetToken.mockResolvedValue({ data: { valid: true } });
    authAPI.resetPassword.mockResolvedValue({ data: { message: 'Password updated successfully' } });
    render(
      <MemoryRouter initialEntries={[`/reset-password?token=${validToken}`]}>
        <Routes>
          <Route path="/reset-password" element={<ResetPassword />} />
          <Route path="/password-reset-success" element={<PasswordResetSuccess />} />
        </Routes>
      </MemoryRouter>
    );

    const newPassword = await screen.findByLabelText('New password');
    const confirmPassword = screen.getByLabelText('Confirm password');
    fireEvent.change(newPassword, { target: { value: 'GoodPass123' } });
    fireEvent.change(confirmPassword, { target: { value: 'Different123' } });
    fireEvent.click(screen.getByRole('button', { name: 'Update Password' }));
    expect(await screen.findByRole('alert')).toHaveTextContent('Passwords do not match');
    expect(authAPI.resetPassword).not.toHaveBeenCalled();

    fireEvent.change(confirmPassword, { target: { value: 'GoodPass123' } });
    fireEvent.click(screen.getByRole('button', { name: 'Update Password' }));
    await waitFor(() => expect(authAPI.resetPassword).toHaveBeenCalledWith({
      token: validToken,
      password: 'GoodPass123',
      confirmPassword: 'GoodPass123'
    }));
    expect(await screen.findByRole('heading', { name: 'Password Updated' })).toBeInTheDocument();
  });
});
