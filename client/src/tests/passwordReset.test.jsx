import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import LoginPage from '../pages/LoginPage.jsx';
import ForgotPasswordPage from '../pages/ForgotPasswordPage.jsx';
import ResetPasswordPage from '../pages/ResetPasswordPage.jsx';

const mockRequestPasswordReset = vi.fn();
const mockConfirmPasswordReset = vi.fn();

vi.mock('../context/AuthContext.jsx', () => ({
  useAuth: () => ({
    user: null,
    isAuthenticated: false,
    loading: false,
    login: vi.fn()
  })
}));

vi.mock('../services/authService.js', () => ({
  requestPasswordReset: (...args) => mockRequestPasswordReset(...args),
  confirmPasswordReset: (...args) => mockConfirmPasswordReset(...args)
}));

describe('Forgot Password & Reset Password Frontend Flow', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('renders Forgot password link on LoginPage', () => {
    render(
      <MemoryRouter initialEntries={['/login']}>
        <LoginPage />
      </MemoryRouter>
    );

    const link = screen.getByRole('link', { name: /Forgot password\?/i });
    expect(link).toHaveAttribute('href', '/forgot-password');
  });

  it('validates email, shows loading, success, and error states on ForgotPasswordPage', async () => {
    let resolvePromise;
    mockRequestPasswordReset.mockImplementation(
      () =>
        new Promise((resolve) => {
          resolvePromise = resolve;
        })
    );

    render(
      <MemoryRouter initialEntries={['/forgot-password']}>
        <ForgotPasswordPage />
      </MemoryRouter>
    );

    fireEvent.click(screen.getByRole('button', { name: /Send Reset Link/i }));
    expect(await screen.findByRole('alert')).toHaveTextContent(/valid email/i);

    fireEvent.change(screen.getByLabelText(/Email Address/i), {
      target: { value: 'Ada@Example.com' }
    });
    fireEvent.click(screen.getByRole('button', { name: /Send Reset Link/i }));

    expect(screen.getByRole('button', { name: /Sending Reset Link\.\.\./i })).toBeDisabled();

    resolvePromise({
      success: true,
      message: 'If an account with that email exists, a password reset link has been sent.'
    });

    expect(await screen.findByRole('status')).toHaveTextContent(/password reset link has been sent/i);
    expect(mockRequestPasswordReset).toHaveBeenCalledWith({ email: 'ada@example.com' });

    mockRequestPasswordReset.mockRejectedValueOnce(
      new Error('Too many password reset requests.')
    );
    fireEvent.click(screen.getByRole('button', { name: /Send Reset Link/i }));
    expect(await screen.findByRole('alert')).toHaveTextContent(/Too many password reset requests/i);
  });

  it('validates missing token, weak/mismatched passwords, and handles reset success on ResetPasswordPage', async () => {
    const { unmount } = render(
      <MemoryRouter initialEntries={['/reset-password']}>
        <ResetPasswordPage />
      </MemoryRouter>
    );

    expect(screen.getByRole('alert')).toHaveTextContent(/token is missing/i);
    expect(screen.getByRole('button', { name: /Reset Password/i })).toBeDisabled();
    unmount();

    mockConfirmPasswordReset.mockResolvedValueOnce({
      success: true,
      message: 'Your password has been reset successfully.'
    });

    render(
      <MemoryRouter initialEntries={['/reset-password?token=validtoken1234567890abcdef']}>
        <ResetPasswordPage />
      </MemoryRouter>
    );

    fireEvent.change(screen.getByLabelText(/^New Password$/i), {
      target: { value: 'short' }
    });
    fireEvent.change(screen.getByLabelText(/Confirm New Password/i), {
      target: { value: 'short' }
    });
    fireEvent.click(screen.getByRole('button', { name: /Reset Password/i }));
    expect(await screen.findByRole('alert')).toHaveTextContent(/at least 8 characters/i);

    fireEvent.change(screen.getByLabelText(/^New Password$/i), {
      target: { value: 'StrongPass1' }
    });
    fireEvent.change(screen.getByLabelText(/Confirm New Password/i), {
      target: { value: 'DifferentPass2' }
    });
    fireEvent.click(screen.getByRole('button', { name: /Reset Password/i }));
    expect(await screen.findByRole('alert')).toHaveTextContent(/do not match/i);

    fireEvent.change(screen.getByLabelText(/Confirm New Password/i), {
      target: { value: 'StrongPass1' }
    });
    fireEvent.click(screen.getByRole('button', { name: /Reset Password/i }));

    await waitFor(() => {
      expect(mockConfirmPasswordReset).toHaveBeenCalledWith({
        token: 'validtoken1234567890abcdef',
        password: 'StrongPass1'
      });
    });

    expect(await screen.findByRole('status')).toHaveTextContent(/reset successfully/i);
    expect(screen.getByRole('link', { name: /Return to Sign In/i })).toHaveAttribute('href', '/login');
  });
});
