/**
 * UNCOVER - Reset Password Page
 * Reads the single-use token from ?token=... and validates new password strength.
 */

import { useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { KeyRound, AlertCircle, CheckCircle2, ArrowRight } from 'lucide-react';
import { confirmPasswordReset } from '../services/authService.js';

const PASSWORD_STRENGTH = /^(?=.*[A-Za-z])(?=.*\d).{8,128}$/;

export default function ResetPasswordPage() {
  const [searchParams] = useSearchParams();
  const token = (searchParams.get('token') || '').trim();

  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [error, setError] = useState('');
  const [successMessage, setSuccessMessage] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSuccessMessage('');

    if (!token || token.length < 16) {
      setError('Password reset token is missing or invalid. Please request a new reset link.');
      return;
    }

    if (!PASSWORD_STRENGTH.test(password)) {
      setError('Password must be at least 8 characters and include a letter and a number.');
      return;
    }

    if (password !== confirmPassword) {
      setError('Passwords do not match.');
      return;
    }

    setSubmitting(true);
    try {
      const res = await confirmPasswordReset({ token, password });
      setSuccessMessage(
        res?.message ||
          'Your password has been reset successfully. You can now sign in with your new password.'
      );
      setPassword('');
      setConfirmPassword('');
    } catch (err) {
      setError(err.message || 'Unable to reset password. The link may be invalid or expired.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="container" style={{ padding: '72px 24px', maxWidth: 460 }}>
      <div className="cosmic-card" style={{ padding: 32 }}>
        <div className="mono" style={{ fontSize: '0.75rem', color: 'var(--accent-lime)', marginBottom: 8 }}>
          PASSWORD RESET
        </div>
        <h1 style={{ fontSize: '1.85rem', marginBottom: 8 }}>Choose a new password</h1>
        <p style={{ fontSize: '0.9rem', color: 'var(--text-secondary)', marginBottom: 24 }}>
          Use at least 8 characters with both letters and numbers. Resetting your password signs out existing sessions.
        </p>

        {!token && !successMessage && (
          <div
            role="alert"
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: 8,
              background: 'var(--status-disputed-bg)',
              color: 'var(--status-disputed)',
              border: '1px solid rgba(255, 117, 102, 0.35)',
              borderRadius: 'var(--radius-sm)',
              padding: '10px 12px',
              fontSize: '0.86rem',
              marginBottom: 18
            }}
          >
            <AlertCircle size={16} />
            <span>Reset token is missing from the URL. Request a new password reset link.</span>
          </div>
        )}

        {error && (
          <div
            role="alert"
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: 8,
              background: 'var(--status-disputed-bg)',
              color: 'var(--status-disputed)',
              border: '1px solid rgba(255, 117, 102, 0.35)',
              borderRadius: 'var(--radius-sm)',
              padding: '10px 12px',
              fontSize: '0.86rem',
              marginBottom: 18
            }}
          >
            <AlertCircle size={16} />
            <span>{error}</span>
          </div>
        )}

        {successMessage ? (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
            <div
              role="status"
              style={{
                display: 'flex',
                alignItems: 'flex-start',
                gap: 8,
                background: 'var(--status-verified-bg)',
                color: 'var(--status-verified)',
                border: '1px solid rgba(92, 224, 160, 0.35)',
                borderRadius: 'var(--radius-sm)',
                padding: '12px',
                fontSize: '0.86rem'
              }}
            >
              <CheckCircle2 size={16} style={{ flexShrink: 0, marginTop: 2 }} />
              <span>{successMessage}</span>
            </div>

            <Link to="/login" className="btn btn-lime" style={{ width: '100%' }}>
              Return to Sign In
              <ArrowRight size={16} />
            </Link>
          </div>
        ) : (
          <form onSubmit={handleSubmit} noValidate style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
            <div>
              <label htmlFor="newPassword" style={{ display: 'block', fontSize: '0.84rem', fontWeight: 600, marginBottom: 6 }}>
                New Password
              </label>
              <input
                id="newPassword"
                type="password"
                className="cosmic-input"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Min 8 chars (letter + number)"
                autoComplete="new-password"
                required
              />
            </div>

            <div>
              <label htmlFor="confirmPassword" style={{ display: 'block', fontSize: '0.84rem', fontWeight: 600, marginBottom: 6 }}>
                Confirm New Password
              </label>
              <input
                id="confirmPassword"
                type="password"
                className="cosmic-input"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                placeholder="Re-enter your new password"
                autoComplete="new-password"
                required
              />
            </div>

            <button
              type="submit"
              disabled={submitting || !token}
              className="btn btn-lime"
              style={{ marginTop: 6, width: '100%' }}
            >
              <KeyRound size={16} />
              {submitting ? 'Resetting Password...' : 'Reset Password'}
            </button>
          </form>
        )}

        <div style={{ marginTop: 22, textAlign: 'center', fontSize: '0.88rem', color: 'var(--text-secondary)' }}>
          Need a new link?{' '}
          <Link to="/forgot-password" style={{ color: 'var(--accent-blue)', fontWeight: 600 }}>
            Request reset email
          </Link>
        </div>
      </div>
    </div>
  );
}
