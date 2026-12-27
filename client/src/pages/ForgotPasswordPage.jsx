/**
 * UNCOVER - Forgot Password Page
 */

import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Mail, AlertCircle, CheckCircle2, ArrowLeft } from 'lucide-react';
import { requestPasswordReset } from '../services/authService.js';

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState('');
  const [error, setError] = useState('');
  const [successMessage, setSuccessMessage] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSuccessMessage('');

    const cleanEmail = email.trim().toLowerCase();
    if (!cleanEmail || !cleanEmail.includes('@')) {
      setError('Please enter a valid email address.');
      return;
    }

    setSubmitting(true);
    try {
      const res = await requestPasswordReset({ email: cleanEmail });
      setSuccessMessage(
        res?.message ||
          'If an account with that email exists, a password reset link has been sent.'
      );
    } catch (err) {
      setError(err.message || 'Unable to process password reset request.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="container" style={{ padding: '72px 24px', maxWidth: 460 }}>
      <div className="cosmic-card" style={{ padding: 32 }}>
        <div className="mono" style={{ fontSize: '0.75rem', color: 'var(--accent-blue)', marginBottom: 8 }}>
          ACCOUNT RECOVERY
        </div>
        <h1 style={{ fontSize: '1.85rem', marginBottom: 8 }}>Forgot your password?</h1>
        <p style={{ fontSize: '0.9rem', color: 'var(--text-secondary)', marginBottom: 24 }}>
          Enter your account email and we will send a single-use reset link valid for 15 minutes.
        </p>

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

        {successMessage && (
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
              fontSize: '0.86rem',
              marginBottom: 18
            }}
          >
            <CheckCircle2 size={16} style={{ flexShrink: 0, marginTop: 2 }} />
            <span>{successMessage}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} noValidate style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          <div>
            <label htmlFor="forgotEmail" style={{ display: 'block', fontSize: '0.84rem', fontWeight: 600, marginBottom: 6 }}>
              Email Address
            </label>
            <input
              id="forgotEmail"
              type="email"
              className="cosmic-input"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="researcher@example.com"
              autoComplete="email"
              required
            />
          </div>

          <button type="submit" disabled={submitting} className="btn btn-lime" style={{ marginTop: 6, width: '100%' }}>
            <Mail size={16} />
            {submitting ? 'Sending Reset Link...' : 'Send Reset Link'}
          </button>
        </form>

        <div style={{ marginTop: 22, textAlign: 'center', fontSize: '0.88rem', color: 'var(--text-secondary)' }}>
          <Link to="/login" style={{ display: 'inline-flex', alignItems: 'center', gap: 6, color: 'var(--accent-lime)', fontWeight: 600 }}>
            <ArrowLeft size={14} />
            Back to Sign In
          </Link>
        </div>
      </div>
    </div>
  );
}
